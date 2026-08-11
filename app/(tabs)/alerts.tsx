import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useEffect, useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { RouteBadge, SectionHeading } from "@/components/transit-ui";
import { getRoute, serviceAlerts, type ServiceAlert } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import { ScreenContainer } from "@/components/screen-container";

export default function AlertsScreen() {
  const { alertedRoutes, markAlertsRead, toggleRouteAlert } = useTransitStore();
  useEffect(() => { markAlertsRead(); }, [markAlertsRead]);
  const plannedAlerts = useMemo(() => alertedRoutes.map((routeId) => ({ id: `reminder-${routeId}`, routeId, severity: "info" as const, title: "Arrival reminder enabled", detail: "We will keep this route in your in-app alerts list.", updatedLabel: "Your preference" })), [alertedRoutes]);
  const allAlerts = [...plannedAlerts, ...serviceAlerts];

  return (
    <ScreenContainer className="flex-1">
      <FlatList
        data={allAlerts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<View><Text style={styles.kicker}>STAY INFORMED</Text><Text style={styles.title}>Alerts</Text><Text style={styles.subtitle}>Service notes and your saved arrival reminders.</Text><SectionHeading title="Latest updates" /></View>}
        renderItem={({ item }) => <AlertCard alert={item} onRemove={item.id.startsWith("reminder-") ? () => toggleRouteAlert(item.routeId) : undefined} />}
        ListEmptyComponent={<View style={styles.empty}><MaterialIcons name="notifications-none" size={29} color="#1479E8" /><Text style={styles.emptyTitle}>All quiet for now</Text><Text style={styles.emptyCopy}>Route notices and arrival reminders will appear here.</Text></View>}
        ListFooterComponent={<View style={styles.help}><Text style={styles.helpTitle}>About this demo</Text><Text style={styles.helpCopy}>These notices are local sample data. Enabling an arrival reminder stores it in the app but does not send a device notification.</Text><Pressable onPress={() => router.push("/search" as never)}><Text style={styles.helpAction}>Browse routes</Text></Pressable></View>}
      />
    </ScreenContainer>
  );
}

function AlertCard({ alert, onRemove }: { alert: ServiceAlert; onRemove?: () => void }) {
  const route = getRoute(alert.routeId);
  if (!route) return null;
  const warning = alert.severity === "warning";
  return <Pressable onPress={() => router.push(`/route/${route.id}` as never)} style={({ pressed }) => [styles.card, warning && styles.cardWarning, pressed && styles.pressed]}><View style={styles.cardHeader}><View style={styles.alertIcon}>{<MaterialIcons name={warning ? "warning-amber" : "notifications-active"} size={20} color={warning ? "#E38216" : "#1479E8"} />}</View><View style={styles.cardMain}><View style={styles.routeLine}><RouteBadge route={route} compact /><Text style={styles.updated}>{alert.updatedLabel}</Text>{onRemove ? <Pressable onPress={onRemove} hitSlop={8}><MaterialIcons name="close" size={18} color="#829AB1" /></Pressable> : null}</View><Text style={styles.alertTitle}>{alert.title}</Text><Text style={styles.alertDetail}>{alert.detail}</Text></View></View></Pressable>;
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 32, flexGrow: 1 }, kicker: { color: "#52708D", letterSpacing: 1.2, fontWeight: "800", fontSize: 11, marginTop: 8 }, title: { color: "#102A43", fontSize: 28, fontWeight: "800", letterSpacing: -0.6, marginTop: 7 }, subtitle: { color: "#627D98", fontSize: 15, lineHeight: 21, marginTop: 6, marginBottom: 22 },
  card: { borderRadius: 18, borderWidth: 1, borderColor: "#D8E9FA", backgroundColor: "#FFFFFF", padding: 14, marginBottom: 11 }, cardWarning: { borderColor: "#F8D7A9", backgroundColor: "#FFFDF8" }, cardHeader: { flexDirection: "row", gap: 11 }, alertIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#EFF7FF", alignItems: "center", justifyContent: "center" }, cardMain: { flex: 1 }, routeLine: { flexDirection: "row", gap: 8, alignItems: "center" }, updated: { flex: 1, color: "#829AB1", fontSize: 11, fontWeight: "600" }, alertTitle: { color: "#243B53", fontSize: 15, lineHeight: 20, fontWeight: "800", marginTop: 10 }, alertDetail: { color: "#627D98", fontSize: 13, lineHeight: 19, marginTop: 4 },
  empty: { marginTop: 4, padding: 28, alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: "#E8EFF5" }, emptyTitle: { color: "#102A43", fontSize: 17, fontWeight: "800", marginTop: 12 }, emptyCopy: { color: "#627D98", textAlign: "center", lineHeight: 20, marginTop: 5 }, help: { marginTop: 22, padding: 15, backgroundColor: "#EDF6FF", borderRadius: 16 }, helpTitle: { color: "#376B9B", fontWeight: "800", fontSize: 14 }, helpCopy: { color: "#52708D", lineHeight: 19, fontSize: 13, marginTop: 5 }, helpAction: { color: "#1479E8", fontSize: 13, fontWeight: "800", marginTop: 11 }, pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] },
});
