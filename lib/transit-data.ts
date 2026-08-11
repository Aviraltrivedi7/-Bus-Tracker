export type DataStatus = "verified-corridor" | "historical-fare" | "official-app-handoff";

export type TransitSource = {
  label: string;
  url: string;
  reviewedOn: string;
};

export type Stop = {
  id: string;
  name: string;
  nameHindi: string;
  amenities: string[];
};

export type TransitRoute = {
  id: string;
  number: string;
  name: string;
  nameHindi: string;
  color: string;
  originStopId: string;
  destinationStopId: string;
  source: TransitSource;
  status: DataStatus;
  stopCoverage: "endpoints-only";
  fareStatus: "current-fare-not-published";
};

// Retained only for component type compatibility. Bus Tracker Pro intentionally does not create simulated vehicles.
export type Vehicle = {
  id: string;
  routeId: string;
  label: string;
  nextStopId: string;
  minutesAway: number;
  occupancy: number;
  capacity: number;
  isAccessible: boolean;
  isAC: boolean;
  status: "on-time" | "delayed" | "service-alert";
  delayMinutes?: number;
};

export type ServiceAlert = {
  id: string;
  routeId: string;
  severity: "info" | "warning";
  title: string;
  detail: string;
  updatedLabel: string;
};

export const DATA_REVIEWED_ON = "11 Aug 2026";
export const KANPUR_EBUS_PORTAL_URL = "https://e-bus.kanpursmartcity.org/";
export const CHALO_KANPUR_URL = "https://chalo.com/kanpur";
export const ECITYBUS_UP_URL = "https://play.google.com/store/apps/details?id=com.up.eCitybus&hl=en_US";

export const stops: Stop[] = [
  { id: "sanjeev-nagar", name: "Sanjeev Nagar", nameHindi: "संजीव नगर", amenities: [] },
  { id: "iit-kanpur", name: "IIT Kanpur", nameHindi: "आईआईटी कानपुर", amenities: [] },
  { id: "ghanta-ghar", name: "Ghanta Ghar", nameHindi: "घंटा घर", amenities: [] },
  { id: "bindki", name: "Bindki", nameHindi: "बिंदकी", amenities: [] },
  { id: "raniya", name: "Raniya", nameHindi: "रानिया", amenities: [] },
  { id: "jajmau", name: "Jajmau", nameHindi: "जाजमऊ", amenities: [] },
  { id: "bithoor", name: "Bithoor", nameHindi: "बिठूर", amenities: [] },
];

const portalSource: TransitSource = {
  label: "Kanpur Smart City e-Bus portal",
  url: KANPUR_EBUS_PORTAL_URL,
  reviewedOn: DATA_REVIEWED_ON,
};

// These corridors are the routes publicly indexed by the Kanpur Smart City e-Bus portal.
// Only endpoints are stored because a current, complete official stop sequence was not available for retrieval.
export const routes: TransitRoute[] = [
  { id: "ke1", number: "KE1", name: "Sanjeev Nagar → IIT Kanpur", nameHindi: "संजीव नगर → आईआईटी कानपुर", color: "#1479E8", originStopId: "sanjeev-nagar", destinationStopId: "iit-kanpur", source: portalSource, status: "verified-corridor", stopCoverage: "endpoints-only", fareStatus: "current-fare-not-published" },
  { id: "ke1c", number: "KE1C", name: "Ghanta Ghar → Bindki", nameHindi: "घंटा घर → बिंदकी", color: "#6B5DE6", originStopId: "ghanta-ghar", destinationStopId: "bindki", source: portalSource, status: "verified-corridor", stopCoverage: "endpoints-only", fareStatus: "current-fare-not-published" },
  { id: "ke2", number: "KE2", name: "Ghanta Ghar → Raniya", nameHindi: "घंटा घर → रानिया", color: "#0E9F93", originStopId: "ghanta-ghar", destinationStopId: "raniya", source: portalSource, status: "verified-corridor", stopCoverage: "endpoints-only", fareStatus: "current-fare-not-published" },
  { id: "ke4", number: "KE4", name: "Jajmau → Bithoor", nameHindi: "जाजमऊ → बिठूर", color: "#E07B28", originStopId: "jajmau", destinationStopId: "bithoor", source: portalSource, status: "verified-corridor", stopCoverage: "endpoints-only", fareStatus: "current-fare-not-published" },
];

export const historicalFareReference = [
  { distance: "0–3 km", fare: "₹3–₹5" },
  { distance: "3–6 km", fare: "₹6–₹10" },
  { distance: "6–10 km", fare: "₹10–₹15" },
  { distance: "10–14 km", fare: "₹14–₹22" },
  { distance: "14–19 km", fare: "₹19–₹30" },
  { distance: "19–24 km", fare: "₹24–₹35" },
  { distance: "24–30 km", fare: "₹30–₹40" },
  { distance: "30–36 km", fare: "₹36–₹45" },
  { distance: "36–42 km", fare: "₹42–₹50" },
] as const;

export const dataSources = [
  { id: "route-portal", title: "Kanpur Smart City e-Bus portal", detail: "Published electric-bus corridor listing. Complete stop sequences and a current fare chart could not be retrieved during review.", url: KANPUR_EBUS_PORTAL_URL, badge: "Route corridors" },
  { id: "chalo", title: "Chalo × KCTSL", detail: "Chalo states that it provides live bus tracking in Kanpur through its partnership with Kanpur City Transport Service Limited.", url: CHALO_KANPUR_URL, badge: "Official live service" },
  { id: "ecitybus", title: "eCityBus UP", detail: "Official Directorate of Urban Transport app describing GPS bus tracking, ETA, routes, tickets, and passes.", url: ECITYBUS_UP_URL, badge: "Official app" },
] as const;

export const vehicles: Vehicle[] = [];
export const serviceAlerts: ServiceAlert[] = [];

export function getRoute(routeId: string | undefined) { return routes.find((route) => route.id === routeId); }
export function getStop(stopId: string | undefined) { return stops.find((stop) => stop.id === stopId); }
export function getRouteVehicles(_routeId: string) { return [] as Vehicle[]; }
export function getOccupancyLabel(_vehicle: Vehicle) { return "Not published"; }
export function getStatusLabel(_vehicle: Vehicle) { return "Live status is in the official service"; }
export function getRouteAlert(_routeId: string) { return undefined; }

export function findRoutes(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return routes;
  return routes.filter((route) => `${route.number} ${route.name} ${route.nameHindi}`.toLowerCase().includes(normalized));
}
