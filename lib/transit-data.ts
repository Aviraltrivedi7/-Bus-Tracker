export type VehicleStatus = "on-time" | "delayed" | "service-alert";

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
  durationMinutes: number;
  fare: number;
  color: string;
  stops: string[];
};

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
  status: VehicleStatus;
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

export const stops: Stop[] = [
  { id: "central", name: "Kanpur Central", nameHindi: "कानपुर सेंट्रल", amenities: ["Shelter", "Seats", "Live board"] },
  { id: "z-square", name: "Z Square Mall", nameHindi: "जेड स्क्वायर मॉल", amenities: ["Shelter", "Seats"] },
  { id: "chunniganj", name: "Chunniganj", nameHindi: "चुन्नीगंज", amenities: ["Shelter", "Seats"] },
  { id: "rawatpur", name: "Rawatpur", nameHindi: "रावतपुर", amenities: ["Shelter", "Seats"] },
  { id: "kalyanpur", name: "Kalyanpur", nameHindi: "कल्याणपुर", amenities: ["Shelter", "Seats", "Live board"] },
  { id: "iit", name: "IIT Kanpur", nameHindi: "आईआईटी कानपुर", amenities: ["Shelter", "Wi-Fi", "Seats"] },
  { id: "phool-bagh", name: "Phool Bagh", nameHindi: "फूल बाग", amenities: ["Shelter", "Live board"] },
  { id: "tatmill", name: "Tatmill", nameHindi: "टाटमिल", amenities: ["Shelter", "Seats"] },
  { id: "ramadevi", name: "Ramadevi", nameHindi: "रामादेवी", amenities: ["Shelter", "Live board"] },
  { id: "jajmau", name: "Jajmau", nameHindi: "जाजमऊ", amenities: ["Shelter", "Seats"] },
  { id: "panki", name: "Panki", nameHindi: "पनकी", amenities: ["Shelter", "Seats"] },
  { id: "gunti", name: "Gumti No. 5", nameHindi: "गुमटी नंबर 5", amenities: ["Shelter", "Seats"] },
  { id: "bithoor", name: "Bithoor", nameHindi: "बिठूर", amenities: ["Shelter", "Seats"] },
  { id: "azad-nagar", name: "Azad Nagar", nameHindi: "आजाद नगर", amenities: ["Shelter", "Seats"] },
  { id: "naubasta", name: "Naubasta", nameHindi: "नौबस्ता", amenities: ["Shelter", "Seats"] },
  { id: "kidwai", name: "Kidwai Nagar", nameHindi: "किदवई नगर", amenities: ["Shelter", "Seats"] },
  { id: "govind", name: "Govind Nagar", nameHindi: "गोविंद नगर", amenities: ["Shelter", "Seats", "Live board"] },
  { id: "barra", name: "Barra Bypass", nameHindi: "बर्रा बाईपास", amenities: ["Shelter", "Seats"] },
  { id: "civil-lines", name: "Civil Lines", nameHindi: "सिविल लाइन्स", amenities: ["Shelter", "Seats"] },
];

export const routes: TransitRoute[] = [
  { id: "k1", number: "K1", name: "Kanpur Central → IIT Kanpur", nameHindi: "कानपुर सेंट्रल → आईआईटी कानपुर", durationMinutes: 55, fare: 10, color: "#1479E8", stops: ["central", "z-square", "chunniganj", "rawatpur", "kalyanpur", "iit"] },
  { id: "k2", number: "K2", name: "Z Square Mall → Jajmau", nameHindi: "जेड स्क्वायर मॉल → जाजमऊ", durationMinutes: 40, fare: 10, color: "#8B5CF6", stops: ["z-square", "phool-bagh", "central", "tatmill", "ramadevi", "jajmau"] },
  { id: "k3", number: "K3", name: "Panki → Ramadevi", nameHindi: "पनकी → रामादेवी", durationMinutes: 60, fare: 15, color: "#0EA5A4", stops: ["panki", "kalyanpur", "rawatpur", "gunti", "central", "ramadevi"] },
  { id: "k4", number: "K4", name: "Bithoor → Kanpur Central", nameHindi: "बिठूर → कानपुर सेंट्रल", durationMinutes: 75, fare: 20, color: "#F08A24", stops: ["bithoor", "iit", "azad-nagar", "chunniganj", "z-square", "central"] },
  { id: "k5", number: "K5", name: "Naubasta → Civil Lines", nameHindi: "नौबस्ता → सिविल लाइन्स", durationMinutes: 45, fare: 12, color: "#E05454", stops: ["naubasta", "kidwai", "govind", "gunti", "civil-lines"] },
  { id: "k6", number: "K6", name: "Barra Bypass → Tatmill", nameHindi: "बर्रा बाईपास → टाटमिल", durationMinutes: 35, fare: 10, color: "#4B76E8", stops: ["barra", "govind", "central", "tatmill"] },
  { id: "k7", number: "K7", name: "Kidwai Nagar → IIT Kanpur", nameHindi: "किदवई नगर → आईआईटी कानपुर", durationMinutes: 50, fare: 15, color: "#20A464", stops: ["kidwai", "govind", "gunti", "rawatpur", "iit"] },
];

export const vehicles: Vehicle[] = [
  { id: "v1", routeId: "k1", label: "UP-78-1234", nextStopId: "chunniganj", minutesAway: 5, occupancy: 35, capacity: 50, isAccessible: true, isAC: true, status: "on-time" },
  { id: "v2", routeId: "k1", label: "UP-78-5678", nextStopId: "iit", minutesAway: 8, occupancy: 42, capacity: 50, isAccessible: true, isAC: false, status: "delayed", delayMinutes: 4 },
  { id: "v3", routeId: "k2", label: "UP-78-9012", nextStopId: "z-square", minutesAway: 2, occupancy: 20, capacity: 60, isAccessible: true, isAC: true, status: "on-time" },
  { id: "v4", routeId: "k3", label: "UP-78-1122", nextStopId: "gunti", minutesAway: 10, occupancy: 15, capacity: 50, isAccessible: false, isAC: false, status: "on-time" },
  { id: "v5", routeId: "k5", label: "UP-78-3344", nextStopId: "govind", minutesAway: 15, occupancy: 48, capacity: 50, isAccessible: true, isAC: true, status: "delayed", delayMinutes: 10 },
];

export const serviceAlerts: ServiceAlert[] = [
  { id: "alert-k1", routeId: "k1", severity: "info", title: "K1 service is operating", detail: "Two tracked demo vehicles are available on this corridor.", updatedLabel: "Updated just now" },
  { id: "alert-k5", routeId: "k5", severity: "warning", title: "K5 is running behind schedule", detail: "Allow up to 10 extra minutes near Govind Nagar.", updatedLabel: "Updated 8 min ago" },
];

export function getRoute(routeId: string | undefined) {
  return routes.find((route) => route.id === routeId);
}

export function getStop(stopId: string | undefined) {
  return stops.find((stop) => stop.id === stopId);
}

export function getRouteVehicles(routeId: string) {
  return vehicles.filter((vehicle) => vehicle.routeId === routeId).sort((a, b) => a.minutesAway - b.minutesAway);
}

export function getOccupancyLabel(vehicle: Vehicle) {
  const ratio = vehicle.occupancy / vehicle.capacity;
  if (ratio >= 0.9) return "Busy";
  if (ratio >= 0.65) return "Moderate";
  return "Plenty of room";
}

export function getStatusLabel(vehicle: Vehicle) {
  return vehicle.status === "delayed" && vehicle.delayMinutes ? `${vehicle.delayMinutes} min late` : "On time";
}

export function findRoutes(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return routes;
  return routes.filter((route) => {
    const routeStops = route.stops.map((id) => getStop(id)?.name ?? "").join(" ");
    return `${route.number} ${route.name} ${route.nameHindi} ${routeStops}`.toLowerCase().includes(normalized);
  });
}

export function getRouteAlert(routeId: string) {
  return serviceAlerts.find((alert) => alert.routeId === routeId);
}
