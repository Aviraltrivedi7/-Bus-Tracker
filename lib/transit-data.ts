export type TransitSource = { label: string; url: string; reviewedOn: string };
export type PublishedStop = { id: string; name: string; time?: string; demoEtaMinutes?: number; demoOnly?: boolean };
export type FareStatus = { label: string; detail: string };
export type TransitRoute = {
  id: string;
  number: string;
  name: string;
  nameHindi: string;
  color: string;
  source: TransitSource;
  category: "live-ebus" | "published-timetable";
  stops: PublishedStop[];
  departures: string[];
  journeyLabel: string;
  fare: FareStatus;
  portalCode?: string;
};
export type StopRouteLink = { routeId: string; routeNumber: string; routeName: string; category: TransitRoute["category"]; portalCode?: string; scheduledTime?: string };
export type StopDirectoryEntry = { id: string; name: string; routeLinks: StopRouteLink[] };

export type Stop = { id: string; name: string; nameHindi: string; amenities: string[] };
export type Vehicle = { id: string; routeId: string; label: string; nextStopId: string; minutesAway: number; occupancy: number; capacity: number; isAccessible: boolean; isAC: boolean; status: "on-time" | "delayed" | "service-alert"; delayMinutes?: number };
export type ServiceAlert = { id: string; routeId: string; severity: "info" | "warning"; title: string; detail: string; updatedLabel: string };

export const DATA_REVIEWED_ON = "12 Aug 2026";
export const KANPUR_EBUS_PORTAL_URL = "https://e-bus.kanpursmartcity.org/";
export const KCTSL_TIMETABLE_URL = "https://www.uputd.gov.in/article/kanpurctsl-en/bus-timing";
export const PORTAL_ROUTE_CODES = ["KE1", "KE1C", "KE2", "KE4", "KE7", "KE10", "KE6A", "KE12", "KE15", "KE14", "KE11", "KE8", "KE16"] as const;

const livePortal: TransitSource = { label: "Kanpur Smart City e-Bus portal", url: KANPUR_EBUS_PORTAL_URL, reviewedOn: DATA_REVIEWED_ON };
const officialTimetable: TransitSource = { label: "Kanpur City Transport Service Ltd. bus-timing document", url: KCTSL_TIMETABLE_URL, reviewedOn: DATA_REVIEWED_ON };
const suppliedRouteSheet: TransitSource = { label: "Supplied PSIT route-sheet capture", url: "local:scribd-route-capture", reviewedOn: DATA_REVIEWED_ON };
const fareUnavailable: FareStatus = { label: "Current fare not published", detail: "The reviewed portal and supplied timetable sheets do not state a current fare. No fare is estimated." };

const portalRoutes: Array<[string, string, string, string, string]> = [
  ["ke1", "KE1", "Sanjeev Nagar → IIT", "संजीव नगर → आईआईटी", "#1479E8"],
  ["ke1c", "KE1C", "Ghanta Ghar → Bindki", "घंटा घर → बिंदकी", "#6B5DE6"],
  ["ke2", "KE2", "Ghanta Ghar → Raniya", "घंटा घर → रानिया", "#0E9F93"],
  ["ke4", "KE4", "Jajmau → Bithoor", "जाजमऊ → बिठूर", "#E07B28"],
  ["ke7", "KE7", "Ghanta Ghar → Rajaram Chauraha / Yashoda Nagar", "घंटा घर → राजाराम चौराहा / यशोदा नगर", "#C34E7A"],
  ["ke10", "KE10", "Phoolbagh → Phoolbagh", "फूलबाग → फूलबाग", "#268C8C"],
  ["ke6a", "KE6A", "Ghanta Ghar → Ghatampur", "घंटा घर → घाटमपुर", "#4779D6"],
  ["ke12", "KE12", "Bada Chauraha → Unnao Taxi Stand", "बड़ा चौराहा → उन्नाव टैक्सी स्टैंड", "#A96819"],
  ["ke15", "KE15", "Ramadevi → Panki Padav", "रामादेवी → पनकी पड़ाव", "#D65757"],
  ["ke14", "KE14", "Ahirwan Depot → Rawatpur Station", "अहिरवां डिपो → रावतपुर स्टेशन", "#6280C8"],
  ["ke11", "KE11", "Ramadevi → Raniya", "रामादेवी → रानिया", "#9B59B6"],
  ["ke8", "KE8", "Sanjeev Nagar → Jahanabad", "संजीव नगर → जहानाबाद", "#1C9A65"],
  ["ke16", "KE16", "Sanjeev Nagar → Ganga Bairaj", "संजीव नगर → गंगा बैराज", "#4054B2"],
];

const asEndpointStops = (name: string): PublishedStop[] => name.split(" → ").map((stop, index) => ({ id: `${stop.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index}`, name: stop }));

const liveRoutes: TransitRoute[] = portalRoutes.map(([id, number, name, nameHindi, color]) => ({ id, number, name, nameHindi, color, source: livePortal, category: "live-ebus", stops: asEndpointStops(name), departures: [], journeyLabel: "Live bus position available while the route is active", fare: fareUnavailable, portalCode: number }));

const psitRoute1Stops: PublishedStop[] = [
  ["KDA Chauraha"], ["JK I & II (including Jajmau)", "7:45 AM"], ["Harjendra Nagar Chauraha"], ["Rama Devi (including Ahirwa Police Chowki)", "7:50 AM"], ["Shyam Nagar (Dr. Virendra Swaroop School & Harihar Dham)", "7:55 AM"], ["Shyam Nagar By Pass (including Mangla Vihar & Koyala Nagar)", "8:00 AM"], ["Yashoda Nagar By Pass (including Kidwai Nagar Chauraha)", "8:05 AM"], ["Naubasta Thana Chauraha (including Naubasta Bamba)", "8:10 AM"], ["Damodar Nagar Petrol Pumps"], ["Barra By Pass Chauraha (including Barra 2 & Sachan Guest House & Damodar)", "8:15 AM"], ["Priya Hospital & Barra Gaon (including Barra Vishva Bank)"], ["Kargil Petrol Pump (including Shastri Chowk & Dawat Restaurant & Barra Pani Ki)", "8:20 AM"], ["Ambedkar Nagar (including Dabauli & Gujaini)"], ["PSIT", "8:45 AM"],
].map(([name, time], index) => ({ id: `psit-1-${index + 1}`, name, time }));

const psitRoute2Stops: PublishedStop[] = [
  ["LIC Building (including Meerpur Cantt. & Naurana Chauraha)", "7:45 AM"], ["Bara Chauraha", "7:50 AM"], ["Parade Chauraha"], ["Lal Imli Chauraha"], ["Chunni Ganj Chauraha", "7:55 AM"], ["Rajeev Petrol Pumps"], ["Company Bagh Chauraha"], ["Rawatpur Railway Station (including Company Bagh & Azad Nagar)", "8:05 AM"], ["Geeta Nagar Crossing (including Hari Girl Hostel)"], ["9 No. Crossing (including Kalyanpur, Nausheel Dham, IIT & Gurdev Cinema)", "8:10 AM"], ["Anurag Hospital (including Sharda Nagar)"], ["Namak Factory Chauraha (including Brahm Dev Chauraha & Avas Vikas I & III)", "8:15 AM"], ["Gopala Tower"], ["Double Pulla (including Neerksheer Chauraha & Devki Cinema)"], ["Vijay Nagar Galla Mandi Chauraha"], ["Armapur Gate (including Armapur Estate)"], ["Panki MIG Chauraha", "8:20 AM"], ["Bhatia Hotel Chauraha"], ["PSIT", "8:45 AM"],
].map(([name, time], index) => ({ id: `psit-2-${index + 1}`, name, time }));

const timetableRoutes: TransitRoute[] = [
  { id: "psit-1", number: "PSIT 1", name: "KDA Chauraha → PSIT", nameHindi: "केडीए चौराहा → पीएसआईटी", color: "#D34D52", source: suppliedRouteSheet, category: "published-timetable", stops: psitRoute1Stops, departures: ["7:45 AM"], journeyLabel: "Published route-sheet schedule: approximately 60 min", fare: fareUnavailable },
  { id: "psit-2", number: "PSIT 2", name: "LIC Building → PSIT", nameHindi: "एलआईसी बिल्डिंग → पीएसआईटी", color: "#A05EC0", source: suppliedRouteSheet, category: "published-timetable", stops: psitRoute2Stops, departures: ["7:45 AM"], journeyLabel: "Published route-sheet schedule: approximately 60 min", fare: fareUnavailable },
  { id: "kctsl-ng", number: "KCTSL", name: "Naubasta → Ghatampur", nameHindi: "नौबस्ता → घाटमपुर", color: "#1D8DCA", source: officialTimetable, category: "published-timetable", stops: asEndpointStops("Naubasta → Ghatampur"), departures: ["6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM", "8:00 AM", "9:00 AM", "9:30 AM"], journeyLabel: "Published departure timetable; travel duration not stated", fare: fareUnavailable },
  { id: "kctsl-rv", number: "KCTSL", name: "Rawatpur → Vilhaur", nameHindi: "रावतपुर → विल्हौर", color: "#248B6B", source: officialTimetable, category: "published-timetable", stops: asEndpointStops("Rawatpur → Vilhaur"), departures: ["6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM", "8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM"], journeyLabel: "Published departure timetable; travel duration not stated", fare: fareUnavailable },
  { id: "kctsl-jr", number: "KCTSL", name: "Jajmau → Raniya", nameHindi: "जाजमऊ → रानिया", color: "#D07A22", source: officialTimetable, category: "published-timetable", stops: asEndpointStops("Jajmau → Raniya"), departures: ["6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM"], journeyLabel: "Published departure timetable; travel duration not stated", fare: fareUnavailable },
  { id: "kctsl-rs", number: "KCTSL", name: "Ramadevi → Shivrajpur", nameHindi: "रामादेवी → शिवराजपुर", color: "#A13C66", source: officialTimetable, category: "published-timetable", stops: asEndpointStops("Ramadevi → Shivrajpur"), departures: ["6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM"], journeyLabel: "Published departure timetable; travel duration not stated", fare: fareUnavailable },
  { id: "kctsl-ps", number: "KCTSL", name: "Phoolbagh → Shivrajpur", nameHindi: "फूलबाग → शिवराजपुर", color: "#5362CB", source: officialTimetable, category: "published-timetable", stops: asEndpointStops("Phoolbagh → Shivrajpur"), departures: ["6:00 AM", "6:30 AM", "7:30 AM"], journeyLabel: "Published departure timetable; travel duration not stated", fare: fareUnavailable },
  { id: "kctsl-gm", number: "KCTSL", name: "Ghanta Ghar → Musanagar", nameHindi: "घंटा घर → मुसानगर", color: "#3A8B99", source: officialTimetable, category: "published-timetable", stops: asEndpointStops("Ghanta Ghar → Musanagar"), departures: ["6:00 AM", "7:00 AM", "8:00 AM"], journeyLabel: "Published departure timetable; travel duration not stated", fare: fareUnavailable },
];

export const routes: TransitRoute[] = [...liveRoutes, ...timetableRoutes];
export const stops: Stop[] = [];
export const vehicles: Vehicle[] = [];
export const serviceAlerts: ServiceAlert[] = [];
export const historicalFareReference = [] as const;
export const dataSources = [
  { id: "live-portal", title: "Kanpur Smart City e-Bus portal", detail: "Public route list and live bus locations for supported KE routes. This app strips device identifiers before use.", url: KANPUR_EBUS_PORTAL_URL, badge: "Live route source" },
  { id: "kctsl-time", title: "KCTSL official bus-timing document", detail: "Published departures for listed city-bus routes. It does not provide all intermediate stops, fares, or live ETA.", url: KCTSL_TIMETABLE_URL, badge: "Timetable source" },
  { id: "psit-sheet", title: "Supplied PSIT route sheets", detail: "Stop-by-stop student-route schedules supplied by the project owner. Fare information is not stated in the sheets.", url: "local:scribd-route-capture", badge: "Route-sheet source" },
] as const;

export function getRoute(routeId: string | undefined) { return routes.find((route) => route.id === routeId); }
export function getStop(stopId: string | undefined) { return stops.find((stop) => stop.id === stopId); }
export function getRouteVehicles(_routeId: string) { return [] as Vehicle[]; }
export function getOccupancyLabel(_vehicle: Vehicle) { return "Not published"; }
export function getStatusLabel(_vehicle: Vehicle) { return "See live tracker"; }
export function getRouteAlert(_routeId: string) { return undefined; }
export function findRoutes(query: string) { const normalized = query.trim().toLowerCase(); return !normalized ? routes : routes.filter((route) => `${route.number} ${route.name} ${route.nameHindi} ${route.stops.map((stop) => stop.name).join(" ")}`.toLowerCase().includes(normalized)); }

export function getStopDirectory() {
  const byName = new Map<string, StopDirectoryEntry>();
  routes.forEach((route) => route.stops.forEach((stop) => {
    const id = slugify(stop.name);
    const existing = byName.get(id) ?? { id, name: stop.name, routeLinks: [] };
    existing.routeLinks.push({ routeId: route.id, routeNumber: route.number, routeName: route.name, category: route.category, portalCode: route.portalCode, scheduledTime: stop.time });
    byName.set(id, existing);
  }));
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export function findStops(query: string) { const normalized = query.trim().toLowerCase(); const directory = getStopDirectory(); return !normalized ? directory : directory.filter((stop) => stop.name.toLowerCase().includes(normalized)); }
export function getStopDirectoryEntry(stopId: string | undefined) { return getStopDirectory().find((stop) => stop.id === stopId); }

export function getNextPublishedDeparture(route: TransitRoute, now = new Date()) {
  const todayMinutes = now.getHours() * 60 + now.getMinutes();
  const future = route.departures.map((time) => ({ time, minutes: parseClockTime(time) })).find((entry) => entry.minutes >= todayMinutes);
  return future?.time ?? route.departures[0] ?? null;
}

export function getDisplayStops(route: TransitRoute): PublishedStop[] {
  if (route.category !== "live-ebus" || route.stops.length !== 2) return route.stops;
  const [origin, destination] = route.stops;
  return [origin, { id: `${route.id}-demo-stop-a`, name: "Demo intermediate point A", demoEtaMinutes: 12, demoOnly: true }, { id: `${route.id}-demo-stop-b`, name: "Demo intermediate point B", demoEtaMinutes: 24, demoOnly: true }, { ...destination, demoEtaMinutes: 36, demoOnly: true }];
}
export function getDemoEtaMinutes(baseMinutes: number, speedMultiplier: number) { return Math.max(1, Math.round(baseMinutes / Math.min(1.5, Math.max(0.5, speedMultiplier)))); }
export function getDemoRouteProgress(speedMultiplier: number) { const normalizedSpeed = Math.min(1.5, Math.max(0.5, speedMultiplier)); return Math.round(10 + ((normalizedSpeed - 0.5) / 1) * 80); }

function parseClockTime(value: string) { const match = value.match(/(\d+):(\d+)\s*(AM|PM)/i); if (!match) return -1; let hour = Number(match[1]); const minute = Number(match[2]); const suffix = match[3].toUpperCase(); if (suffix === "PM" && hour !== 12) hour += 12; if (suffix === "AM" && hour === 12) hour = 0; return hour * 60 + minute; }
function slugify(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
