import { haversineMeters } from "./proximity-alerts";

export type Coordinate = { latitude: number; longitude: number };
export type LiveVehiclePoint = Coordinate & { busNumber: string; routeCode: string };
export type NearestLiveBus = LiveVehiclePoint & { distanceMeters: number };

/** Returns the closest vehicle using public GPS coordinates and the rider's foreground location. */
export function findNearestLiveBus(riderLocation: Coordinate | null | undefined, vehicles: LiveVehiclePoint[]): NearestLiveBus | null {
  if (!riderLocation || !vehicles.length) return null;
  return vehicles.reduce<NearestLiveBus | null>((nearest, vehicle) => {
    const distanceMeters = Math.round(haversineMeters(riderLocation.latitude, riderLocation.longitude, vehicle.latitude, vehicle.longitude));
    return !nearest || distanceMeters < nearest.distanceMeters ? { ...vehicle, distanceMeters } : nearest;
  }, null);
}

/** Formats a straight-line distance without suggesting a travel route or ETA. */
export function formatDistanceMeters(distanceMeters: number) {
  if (distanceMeters < 1000) return `${distanceMeters} m`;
  const kilometers = distanceMeters / 1000;
  return `${Number(kilometers.toFixed(kilometers >= 10 ? 0 : 1))} km`;
}
