import { getFavouriteEndpointTargets, haversineMeters } from "./proximity-alerts";

export type RiderCoordinate = { latitude: number; longitude: number };
export type LiveRouteSnapshot = { routeCode: string; path: RiderCoordinate[] };
export type NearbySavedStop = RiderCoordinate & { id: string; title: string; detail: string; distanceMeters: number; routeId: string };

/**
 * Finds saved favourite stops only where the public portal supplies the route endpoint coordinate.
 * Intermediate stop coordinates are deliberately excluded because they are not published consistently.
 */
export function getNearbySavedStops(input: { riderLocation: RiderCoordinate | null; favouriteStopIds: string[]; favouriteStopNicknames: Record<string, string>; snapshots: LiveRouteSnapshot[]; radiusMeters: number }) {
  const { riderLocation, favouriteStopIds, favouriteStopNicknames, snapshots, radiusMeters } = input;
  if (!riderLocation) return [] as NearbySavedStop[];
  return getFavouriteEndpointTargets(favouriteStopIds).flatMap((target) => {
    const snapshot = snapshots.find((item) => item.routeCode === target.routeCode);
    const coordinate = target.endpoint === "origin" ? snapshot?.path.at(0) : snapshot?.path.at(-1);
    if (!coordinate) return [];
    const distanceMeters = Math.round(haversineMeters(riderLocation.latitude, riderLocation.longitude, coordinate.latitude, coordinate.longitude));
    if (distanceMeters > radiusMeters) return [];
    const title = favouriteStopNicknames[target.stopId]?.trim() || target.stopName;
    return [{ id: target.stopId, title, detail: `${target.route.number} ${target.endpoint} · ${distanceMeters < 1000 ? `${distanceMeters} m` : `${Number((distanceMeters / 1000).toFixed(1))} km`} straight line`, distanceMeters, routeId: target.route.id, ...coordinate }];
  }).sort((a, b) => a.distanceMeters - b.distanceMeters).filter((stop, index, stops) => stops.findIndex((candidate) => candidate.id === stop.id) === index);
}
