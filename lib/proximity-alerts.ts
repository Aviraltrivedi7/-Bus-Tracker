import { getRoute, getStopDirectoryEntry, type TransitRoute } from "./transit-data";

export const DEFAULT_ALERT_RADIUS_METERS = 750;
export const PROXIMITY_ALERT_COOLDOWN_MS = 4 * 60 * 60 * 1000;
export type LiveSnapshot = { routeCode: string; path: { latitude: number; longitude: number }[]; vehicles: { busNumber: string; latitude: number; longitude: number; routeCode: string }[] };
export type ProximityCandidate = { key: string; stopId: string; stopName: string; routeId: string; routeNumber: string; routeCode: string; busNumber: string; distanceMeters: number };

type EndpointTarget = { stopId: string; stopName: string; route: TransitRoute; routeCode: string; endpoint: "origin" | "destination" };

export function getFavouriteEndpointTargets(favoriteStopIds: string[]): EndpointTarget[] {
  return favoriteStopIds.flatMap((stopId) => {
    const stop = getStopDirectoryEntry(stopId);
    if (!stop) return [];
    return stop.routeLinks.flatMap((link) => {
      if (!link.portalCode) return [];
      const route = getRoute(link.routeId);
      if (!route) return [];
      const index = route.stops.findIndex((routeStop) => routeStop.name === stop.name);
      if (index !== 0 && index !== route.stops.length - 1) return [];
      return [{ stopId, stopName: stop.name, route, routeCode: link.portalCode, endpoint: index === 0 ? "origin" as const : "destination" as const }];
    });
  });
}

export function findProximityCandidates(favoriteStopIds: string[], snapshots: LiveSnapshot[], radiusMeters = DEFAULT_ALERT_RADIUS_METERS, radiusByStop: Record<string, number> = {}) {
  return getFavouriteEndpointTargets(favoriteStopIds).flatMap((target) => {
    const snapshot = snapshots.find((item) => item.routeCode === target.routeCode);
    const endpoint = target.endpoint === "origin" ? snapshot?.path.at(0) : snapshot?.path.at(-1);
    if (!snapshot || !endpoint) return [];
    return snapshot.vehicles.flatMap((bus) => {
      const distanceMeters = haversineMeters(endpoint.latitude, endpoint.longitude, bus.latitude, bus.longitude);
      return distanceMeters <= (radiusByStop[target.stopId] ?? radiusMeters) ? [{ key: `${target.stopId}:${target.routeCode}:${bus.busNumber}`, stopId: target.stopId, stopName: target.stopName, routeId: target.route.id, routeNumber: target.route.number, routeCode: target.routeCode, busNumber: bus.busNumber, distanceMeters: Math.round(distanceMeters) }] : [];
    });
  });
}

export function canSendProximityAlert(log: Record<string, number>, key: string, now = Date.now()) { return !log[key] || now - log[key] >= PROXIMITY_ALERT_COOLDOWN_MS; }
export function haversineMeters(latitudeA: number, longitudeA: number, latitudeB: number, longitudeB: number) { const toRadians = (value: number) => value * Math.PI / 180; const earthRadius = 6_371_000; const deltaLatitude = toRadians(latitudeB - latitudeA); const deltaLongitude = toRadians(longitudeB - longitudeA); const a = Math.sin(deltaLatitude / 2) ** 2 + Math.cos(toRadians(latitudeA)) * Math.cos(toRadians(latitudeB)) * Math.sin(deltaLongitude / 2) ** 2; return 2 * earthRadius * Math.asin(Math.sqrt(a)); }
