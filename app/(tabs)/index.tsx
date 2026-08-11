import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { DemoNote, RouteBadge, SectionHeading, StatusPill } from "@/components/transit-ui";
import { getRoute, getStop, vehicles, type Vehicle } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import { ScreenContainer } from "@/components/screen-container";

function relativeRefresh(iso: string) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return seconds < 10 ? "Updated just now" : `Updated ${Math.floor(seconds / 60)} min ago`;
}

export default function HomeScreen() {
  const { savedRoutes, lastRefreshed, refreshSnapshot } = useTransitStore();
  const nearbyVehicles = useMemo(() => vehicles.slice(0, 3), []);

  return (
    <ScreenContainer className="flex-1" containerClassName="bg-background">
      <FlatList
        data={nearbyVehicles}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refreshSnapshot} tintColor="#1479E8" />}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <View>
                <Text style={styles.kicker}>KANPUR TRANSIT</Text>
                <Text style={styles.title}>Your next bus,\nwithout the guesswork.</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Search routes"
                onPress={() => router.push("/search" as never)}
                style={({ pressed }) => [styles.searchButton, pressed && styles.pressed]}
              >
                <MaterialIcons name="search" size={24} color="#1479E8" />
              </Pressable>
            </View>

            <Pressable onPress={() => router.push("/search" as never)} style={({ pressed }) => [styles.tripFinder, pressed && styles.pressed]}>
              <View style={styles.tripFinderIcon}><MaterialIcons name="route" size={22} color="#1479E8" /></View>
              <View style={styles.tripFinderCopy}>
                <Text style={styles.tripFinderLabel}>PLAN A TRIP</Text>
                <Text style={styles.tripFinderTitle}>Where are you going?</Text>
              </View>
              <MaterialIcons name="arrow-forward" size={20} color="#1479E8" />
            </Pressable>

            <View style={styles.snapshotRow}>
              <View style={styles.snapshotLive}><View style={styles.liveDot} /><Text style={styles.snapshotLiveText}>Demo status snapshot</Text></View>
              <Text style={styles.snapshotTime}>{relativeRefresh(lastRefreshed)}</Text>
            </View>

            <View style={styles.quickGrid}>
              <QuickAction icon="directions-bus" label="Track a bus" detail="Live status" onPress={() => router.push("/live/v1" as never)} />
              <QuickAction icon="bookmark" label="Saved routes" detail={`${savedRoutes.length} saved`} onPress={() => router.navigate("/(tabs)/saved" as never)} />
              <QuickAction icon="notifications-none" label="Service alerts" detail="View updates" onPress={() => router.navigate("/(tabs)/alerts" as never)} />
            </View>

            <View style={styles.sectionWrap}>
              <SectionHeading title="Nearby vehicles" action="View all" onAction={() => router.push("/search" as never)} />
            </View>
          </View>
        }
        renderItem={({ item }) => <VehicleCard vehicle={item} />}
        ListFooterComponent={
          <View style={styles.footerNote}>
            <DemoNote>Times and vehicle positions use the local Kanpur demonstration dataset. Pull down to refresh the displayed snapshot.</DemoNote>
          </View>
        }
      />
    </ScreenContainer>
  );
}

function QuickAction({ icon, label, detail, onPress }: { icon: keyof typeof MaterialIcons.glyphMap; label: string; detail: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
      <View style={styles.quickIcon}><MaterialIcons name={icon} size={20} color="#1479E8" /></View>
      <Text style={styles.quickLabel}>{label}</Text>
      <Text style={styles.quickDetail}>{detail}</Text>
    </Pressable>
  );
}

function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const route = getRoute(vehicle.routeId);
  const stop = getStop(vehicle.nextStopId);
  if (!route || !stop) return null;
  return (
    <Pressable onPress={() => router.push(`/live/${vehicle.id}` as never)} style={({ pressed }) => [styles.vehicleCard, pressed && styles.pressed]}>
      <View style={styles.vehicleTop}>
        <View style={styles.routeGroup}>
          <RouteBadge route={route} />
          <View style={styles.routeCopy}>
            <Text style={styles.routeName} numberOfLines={1}>{route.name}</Text>
            <Text style={styles.routeVehicle}>{vehicle.label}</Text>
          </View>
        </View>
        <StatusPill vehicle={vehicle} />
      </View>
      <View style={styles.vehicleDivider} />
      <View style={styles.arrivalRow}>
        <View>
          <Text style={styles.arrivalLabel}>NEXT STOP</Text>
          <Text style={styles.stopName}>{stop.name}</Text>
        </View>
        <View style={styles.etaBlock}>
          <Text style={styles.etaNumber}>{vehicle.minutesAway}</Text>
          <Text style={styles.etaUnit}>min</Text>
        </View>
        <MaterialIcons name="chevron-right" size={22} color="#9FB3C8" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  listContent: { paddingBottom: 32 },
  header: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  kicker: { fontSize: 11, fontWeight: "800", color: "#52708D", letterSpacing: 1.25, marginBottom: 7 },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.8, fontWeight: "800", color: "#102A43" },
  searchButton: { width: 46, height: 46, borderRadius: 15, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#D9E2EC", shadowColor: "#102A43", shadowOpacity: 0.07, shadowOffset: { width: 0, height: 4 }, shadowRadius: 10, elevation: 2 },
  tripFinder: { marginHorizontal: 20, padding: 16, minHeight: 80, borderRadius: 18, backgroundColor: "#102A43", flexDirection: "row", alignItems: "center", gap: 12 },
  tripFinderIcon: { width: 43, height: 43, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: "#E1F0FF" },
  tripFinderCopy: { flex: 1 },
  tripFinderLabel: { color: "#AFCFEF", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  tripFinderTitle: { color: "#FFFFFF", fontSize: 17, lineHeight: 23, fontWeight: "800", marginTop: 3 },
  snapshotRow: { marginHorizontal: 20, marginTop: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  snapshotLive: { flexDirection: "row", alignItems: "center", gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#159B5A" },
  snapshotLiveText: { color: "#52708D", fontSize: 12, fontWeight: "700" },
  snapshotTime: { color: "#829AB1", fontSize: 12, fontWeight: "600" },
  quickGrid: { flexDirection: "row", gap: 10, paddingHorizontal: 20, marginTop: 22, marginBottom: 28 },
  quickAction: { flex: 1, minHeight: 120, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5", borderRadius: 17, padding: 12, shadowColor: "#102A43", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 4 }, shadowRadius: 10, elevation: 1 },
  quickIcon: { width: 34, height: 34, borderRadius: 11, justifyContent: "center", alignItems: "center", backgroundColor: "#EDF6FF", marginBottom: 11 },
  quickLabel: { color: "#102A43", fontSize: 13, lineHeight: 17, fontWeight: "800" },
  quickDetail: { color: "#829AB1", fontSize: 11, lineHeight: 15, fontWeight: "600", marginTop: 3 },
  sectionWrap: { paddingHorizontal: 20 },
  vehicleCard: { backgroundColor: "#FFFFFF", marginHorizontal: 20, marginBottom: 12, borderWidth: 1, borderColor: "#E8EFF5", borderRadius: 18, padding: 15, shadowColor: "#102A43", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 3 }, shadowRadius: 9, elevation: 1 },
  vehicleTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  routeGroup: { flex: 1, flexDirection: "row", gap: 10, alignItems: "center" },
  routeCopy: { flex: 1 },
  routeName: { color: "#243B53", fontWeight: "800", fontSize: 14, lineHeight: 18 },
  routeVehicle: { color: "#829AB1", fontWeight: "600", fontSize: 12, marginTop: 2 },
  vehicleDivider: { height: 1, backgroundColor: "#EDF2F7", marginVertical: 14 },
  arrivalRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrivalLabel: { color: "#829AB1", letterSpacing: 0.7, fontSize: 10, fontWeight: "800" },
  stopName: { color: "#102A43", fontSize: 15, fontWeight: "800", marginTop: 4 },
  etaBlock: { marginLeft: "auto", flexDirection: "row", alignItems: "baseline", gap: 3, marginRight: 8 },
  etaNumber: { color: "#1479E8", fontSize: 26, lineHeight: 31, fontWeight: "800" },
  etaUnit: { color: "#52708D", fontSize: 12, fontWeight: "700" },
  footerNote: { marginHorizontal: 20, marginTop: 10 },
  pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] },
});
