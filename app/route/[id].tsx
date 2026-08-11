import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { ScrollView, Pressable, StyleSheet, Text, View } from "react-native";

import { Amenity, DemoNote, PrimaryButton, RouteBadge, StatusPill } from "@/components/transit-ui";
import { getRoute, getRouteAlert, getRouteVehicles, getStop } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import { ScreenContainer } from "@/components/screen-container";

export default function RouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const route = getRoute(id);
  const { savedRoutes, alertedRoutes, toggleSavedRoute, toggleRouteAlert, recordRouteView } = useTransitStore();
  const vehicles = route ? getRouteVehicles(route.id) : [];
  const serviceAlert = route ? getRouteAlert(route.id) : undefined;
  const isSaved = route ? savedRoutes.includes(route.id) : false;
  const hasReminder = route ? alertedRoutes.includes(route.id) : false;

  useEffect(() => { if (route) recordRouteView(route.id); }, [recordRouteView, route]);

  if (!route) return <MissingRoute />;

  return (
    <ScreenContainer className="flex-1" edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}><MaterialIcons name="arrow-back" size={22} color="#102A43" /></Pressable>
          <Pressable accessibilityLabel={isSaved ? "Remove saved route" : "Save route"} onPress={() => toggleSavedRoute(route.id)} style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}><MaterialIcons name={isSaved ? "bookmark" : "bookmark-border"} size={22} color="#1479E8" /></Pressable>
        </View>
        <View style={styles.routeHeader}>
          <RouteBadge route={route} />
          <View style={styles.routeHeaderCopy}><Text style={styles.routeName}>{route.name}</Text><Text style={styles.routeHindi}>{route.nameHindi}</Text></View>
        </View>
        <View style={styles.statRow}><Stat icon="schedule" value={`${route.durationMinutes} min`} label="Estimated trip" /><Stat icon="payments" value={`₹${route.fare}`} label="Sample fare" /><Stat icon="place" value={`${route.stops.length} stops`} label="One direction" /></View>
        <View style={styles.actionRow}><PrimaryButton icon={isSaved ? "bookmark" : "bookmark-border"} label={isSaved ? "Saved" : "Save route"} secondary={isSaved} onPress={() => toggleSavedRoute(route.id)} style={styles.actionButton} /><PrimaryButton icon={hasReminder ? "notifications-active" : "notifications-none"} label={hasReminder ? "Reminder set" : "Remind me"} secondary={hasReminder} onPress={() => toggleRouteAlert(route.id)} style={styles.actionButton} /></View>
        <DemoNote>{hasReminder ? "This route is in your in-app arrival reminders." : "Set an in-app reminder to keep this route visible in Alerts."}</DemoNote>

        <Text style={styles.sectionTitle}>Next arrivals</Text>
        {vehicles.length ? vehicles.map((vehicle) => { const stop = getStop(vehicle.nextStopId); return <Pressable key={vehicle.id} onPress={() => router.push(`/live/${vehicle.id}` as never)} style={({ pressed }) => [styles.vehicleCard, pressed && styles.pressed]}><View style={styles.vehicleHeader}><View><Text style={styles.vehicleNumber}>{vehicle.label}</Text><Text style={styles.vehicleStop}>Next: {stop?.name ?? "Unknown stop"}</Text></View><StatusPill vehicle={vehicle} /></View><View style={styles.vehicleFooter}><View style={styles.etaPair}><Text style={styles.eta}>{vehicle.minutesAway}</Text><Text style={styles.min}>min away</Text></View><Text style={styles.trackLink}>Track vehicle <MaterialIcons name="chevron-right" size={17} color="#1479E8" /></Text></View></Pressable>; }) : <View style={styles.emptyArrivals}><MaterialIcons name="directions-bus" size={25} color="#829AB1" /><Text style={styles.emptyTitle}>No demo vehicle is active right now</Text><Text style={styles.emptyCopy}>The route timetable and stop order are still available below.</Text></View>}

        {serviceAlert ? <View style={[styles.serviceCard, serviceAlert.severity === "warning" && styles.serviceWarning]}><MaterialIcons name={serviceAlert.severity === "warning" ? "warning-amber" : "info-outline"} size={20} color={serviceAlert.severity === "warning" ? "#E38216" : "#1479E8"} /><View style={styles.serviceCopy}><Text style={styles.serviceTitle}>{serviceAlert.title}</Text><Text style={styles.serviceDetail}>{serviceAlert.detail}</Text></View></View> : null}

        <Text style={styles.sectionTitle}>Stops</Text>
        <View style={styles.stopCard}>{route.stops.map((stopId, index) => { const stop = getStop(stopId); const terminal = index === route.stops.length - 1; return <View key={stopId} style={styles.stopRow}><View style={styles.timeline}><View style={[styles.stopDot, (index === 0 || terminal) && styles.terminalDot]} />{!terminal ? <View style={styles.line} /> : null}</View><View style={styles.stopDetails}><Text style={styles.stopName}>{stop?.name ?? "Unknown stop"}</Text><Text style={styles.stopHindi}>{stop?.nameHindi}</Text>{index === 0 || terminal ? <Text style={styles.terminalLabel}>{index === 0 ? "Starting stop" : "Route terminus"}</Text> : null}</View></View>; })}</View>
        <Text style={styles.sectionTitle}>At the stops</Text>
        <View style={styles.amenities}>{["Shelter", "Seats", "Live board"].map((amenity) => <Amenity key={amenity} icon={amenity === "Live board" ? "tv" : amenity === "Shelter" ? "roofing" : "event-seat"} label={amenity} />)}</View>
      </ScrollView>
    </ScreenContainer>
  );
}

function MissingRoute() { return <ScreenContainer className="items-center justify-center p-6" edges={["top", "bottom", "left", "right"]}><MaterialIcons name="route" size={35} color="#829AB1" /><Text style={styles.missingTitle}>Route not found</Text><Text style={styles.missingCopy}>This route may no longer be available in the local demo data.</Text><PrimaryButton label="Browse routes" onPress={() => router.replace("/search" as never)} style={styles.missingButton} /></ScreenContainer>; }
function Stat({ icon, value, label }: { icon: keyof typeof MaterialIcons.glyphMap; value: string; label: string }) { return <View style={styles.stat}><MaterialIcons name={icon} size={18} color="#1479E8" /><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 38 }, topRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 }, roundButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D9E2EC", justifyContent: "center", alignItems: "center" }, routeHeader: { flexDirection: "row", gap: 13, alignItems: "center", marginTop: 21 }, routeHeaderCopy: { flex: 1 }, routeName: { color: "#102A43", fontWeight: "800", fontSize: 23, lineHeight: 29, letterSpacing: -0.4 }, routeHindi: { color: "#627D98", fontWeight: "600", fontSize: 13, marginTop: 5 }, statRow: { flexDirection: "row", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5", borderRadius: 18, paddingVertical: 14, marginTop: 23 }, stat: { flex: 1, alignItems: "center", gap: 4, borderRightWidth: 1, borderRightColor: "#EDF2F7" }, statValue: { color: "#243B53", fontWeight: "800", fontSize: 14 }, statLabel: { color: "#829AB1", fontSize: 10, textAlign: "center", fontWeight: "600" }, actionRow: { flexDirection: "row", gap: 10, marginTop: 13, marginBottom: 14 }, actionButton: { flex: 1 }, sectionTitle: { color: "#102A43", fontSize: 19, fontWeight: "800", marginTop: 27, marginBottom: 12 }, vehicleCard: { borderWidth: 1, borderColor: "#E8EFF5", backgroundColor: "#FFFFFF", borderRadius: 18, padding: 15, marginBottom: 10 }, vehicleHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }, vehicleNumber: { color: "#243B53", fontWeight: "800", fontSize: 15 }, vehicleStop: { color: "#627D98", fontWeight: "600", fontSize: 12, marginTop: 4 }, vehicleFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 15, paddingTop: 13, borderTopWidth: 1, borderTopColor: "#EDF2F7" }, etaPair: { flexDirection: "row", alignItems: "baseline", gap: 4 }, eta: { fontWeight: "800", color: "#1479E8", fontSize: 22 }, min: { color: "#52708D", fontWeight: "700", fontSize: 12 }, trackLink: { color: "#1479E8", fontWeight: "800", fontSize: 13 }, serviceCard: { flexDirection: "row", gap: 10, borderRadius: 16, backgroundColor: "#EFF7FF", borderWidth: 1, borderColor: "#CDE5FF", padding: 13, marginTop: 12 }, serviceWarning: { backgroundColor: "#FFF9EF", borderColor: "#F8D7A9" }, serviceCopy: { flex: 1 }, serviceTitle: { color: "#243B53", fontWeight: "800", fontSize: 14 }, serviceDetail: { color: "#627D98", fontSize: 12, lineHeight: 18, marginTop: 3 }, stopCard: { padding: 15, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5" }, stopRow: { minHeight: 54, flexDirection: "row" }, timeline: { width: 27, alignItems: "center" }, stopDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#B9C9D8", marginTop: 3, zIndex: 1 }, terminalDot: { backgroundColor: "#1479E8", width: 12, height: 12, borderRadius: 6 }, line: { position: "absolute", top: 13, bottom: -1, width: 2, backgroundColor: "#D9EAF8" }, stopDetails: { flex: 1, paddingBottom: 15 }, stopName: { color: "#243B53", fontWeight: "800", fontSize: 14 }, stopHindi: { color: "#829AB1", fontSize: 12, marginTop: 2 }, terminalLabel: { color: "#1479E8", fontWeight: "700", fontSize: 11, marginTop: 5 }, amenities: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, emptyArrivals: { alignItems: "center", padding: 22, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5" }, emptyTitle: { color: "#243B53", fontWeight: "800", marginTop: 10 }, emptyCopy: { color: "#627D98", textAlign: "center", fontSize: 12, lineHeight: 18, marginTop: 4 }, missingTitle: { color: "#243B53", fontSize: 20, fontWeight: "800", marginTop: 14 }, missingCopy: { color: "#627D98", textAlign: "center", lineHeight: 20, marginTop: 5 }, missingButton: { marginTop: 20, minWidth: 150 }, pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] },
});
