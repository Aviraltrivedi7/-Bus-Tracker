export const PORTAL_ROUTE_CODES = ["KE1", "KE1C", "KE2", "KE4", "KE7", "KE10", "KE6A", "KE12", "KE15", "KE14", "KE11", "KE8", "KE16"] as const;
export type PortalRouteCode = (typeof PORTAL_ROUTE_CODES)[number];

type PortalRow = { lat?: unknown; long?: unknown; bus_number?: unknown; route?: unknown };
type PortalPayload = { result?: PortalRow[] };
export type LiveVehicle = { busNumber: string; latitude: number; longitude: number; routeCode: string };
export type RoutePoint = { latitude: number; longitude: number };

const PORTAL_ORIGIN = "https://e-bus.kanpursmartcity.org";
const LIVE_CACHE_MS = 20_000;
const PATH_CACHE_MS = 10 * 60_000;
const cache = new Map<string, { expiresAt: number; value: unknown }>();

export function isPortalRouteCode(value: string): value is PortalRouteCode { return (PORTAL_ROUTE_CODES as readonly string[]).includes(value); }

export function parseLiveVehicles(payload: unknown): LiveVehicle[] {
  const rows = asRows(payload);
  return rows.flatMap((row) => {
    const latitude = Number(row.lat);
    const longitude = Number(row.long);
    const busNumber = typeof row.bus_number === "string" ? row.bus_number.trim() : "";
    const routeCode = typeof row.route === "string" ? row.route.trim() : "";
    return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude !== 0 && longitude !== 0 && busNumber ? [{ busNumber, latitude, longitude, routeCode }] : [];
  });
}

export function parseRoutePath(payload: unknown): RoutePoint[] { return asRows(payload).flatMap((row) => { const latitude = Number(row.lat); const longitude = Number(row.long); return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude !== 0 && longitude !== 0 ? [{ latitude, longitude }] : []; }); }

export async function getLiveTransitSnapshot(routeCode: PortalRouteCode) {
  const [vehicles, path] = await Promise.all([getCached(`live:${routeCode}`, LIVE_CACHE_MS, () => fetchPortal(`/viewlivebus?route_id=${encodeURIComponent(routeCode)}`).then(parseLiveVehicles)), getCached(`path:${routeCode}`, PATH_CACHE_MS, () => fetchPortal(`/viewbus?route_id=${encodeURIComponent(routeCode)}`).then(parseRoutePath))]);
  return { routeCode, vehicles: vehicles as LiveVehicle[], path: path as RoutePoint[], fetchedAt: new Date().toISOString(), source: "Kanpur Smart City e-Bus portal" };
}
export async function getLiveTransitSnapshots(routeCodes: PortalRouteCode[]) { return Promise.all(routeCodes.map((routeCode) => getLiveTransitSnapshot(routeCode))); }

async function getCached<T>(key: string, ttlMs: number, load: () => Promise<T>) { const current = cache.get(key); if (current && current.expiresAt > Date.now()) return current.value as T; const value = await load(); cache.set(key, { value, expiresAt: Date.now() + ttlMs }); return value; }
async function fetchPortal(path: string): Promise<PortalPayload> { const response = await fetch(`${PORTAL_ORIGIN}${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12_000) }); if (!response.ok) throw new Error(`Live portal unavailable (${response.status})`); const text = await response.text(); return JSON.parse(text) as PortalPayload; }
function asRows(payload: unknown): PortalRow[] { if (typeof payload !== "object" || payload === null || !Array.isArray((payload as PortalPayload).result)) return []; return (payload as PortalPayload).result ?? []; }
