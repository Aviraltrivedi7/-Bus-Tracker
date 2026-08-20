import { getFavouriteEndpointTargets, haversineMeters } from "@/lib/proximity-alerts";

export type MapCoordinate = { latitude: number; longitude: number };
export type NearbySavedTransitMarker = MapCoordinate & { id: string; kind: "saved-route" | "favourite-stop"; title: string; detail: string; routeId: string; stopId?: string };

const NEARBY_MARKER_RADIUS_METERS = 4_000;

/**
 * Builds map overlays only when the live portal supplied the relevant route-endpoint coordinate.
 * Intermediate stop positions are intentionally excluded because the reviewed public source does
 * not publish them for every route.
 */
export function getNearbySavedTransitMarkers(input: {
  riderLocation: MapCoordinate | null;
  routeId: string;
  routeNumber: string;
  path: MapCoordinate[];
  savedRouteIds: string[];
  favouriteStopIds: string[];
  radiusMeters?: number;
}): NearbySavedTransitMarker[] {
  const { riderLocation, routeId, routeNumber, path, savedRouteIds, favouriteStopIds, radiusMeters = NEARBY_MARKER_RADIUS_METERS } = input;
  if (!riderLocation || !path.length) return [];
  const origin = path[0];
  const destination = path[path.length - 1];
  const markers: NearbySavedTransitMarker[] = [];
  const addIfNearby = (marker: NearbySavedTransitMarker) => {
    const distance = haversineMeters(riderLocation.latitude, riderLocation.longitude, marker.latitude, marker.longitude);
    if (distance <= radiusMeters && !markers.some((existing) => existing.id === marker.id)) markers.push(marker);
  };

  if (savedRouteIds.includes(routeId)) {
    const endpoints = [{ coordinate: origin, label: "origin" }, { coordinate: destination, label: "destination" }];
    const nearestEndpoint = endpoints.sort((a, b) => haversineMeters(riderLocation.latitude, riderLocation.longitude, a.coordinate.latitude, a.coordinate.longitude) - haversineMeters(riderLocation.latitude, riderLocation.longitude, b.coordinate.latitude, b.coordinate.longitude))[0];
    addIfNearby({ id: `saved-route:${routeId}:${nearestEndpoint.label}`, kind: "saved-route", title: `Saved route ${routeNumber}`, detail: `Published live-route ${nearestEndpoint.label} coordinate`, routeId, ...nearestEndpoint.coordinate });
  }

  getFavouriteEndpointTargets(favouriteStopIds).filter((target) => target.route.id === routeId).forEach((target) => {
    const coordinate = target.endpoint === "origin" ? origin : destination;
    addIfNearby({ id: `favourite-stop:${target.stopId}`, kind: "favourite-stop", title: target.stopName, detail: `Favourite stop · ${target.route.number} ${target.endpoint}`, routeId: target.route.id, stopId: target.stopId, ...coordinate });
  });

  return markers;
}
