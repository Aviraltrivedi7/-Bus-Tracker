import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { RouteBadge, SectionHeading } from "@/components/transit-ui";
import { getRoute, getRouteVehicles, getStop, type TransitRoute } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import { ScreenContainer } from "@/components/screen-container";

export default function SavedScreen() {
  const { savedRoutes, viewedRoutes, toggleSavedRoute } = useTransitStore();
  const saved = savedRoutes.map(getRoute).filter((route): route is TransitRoute => Boolean(route));
  const recent = viewedRoutes.map(getRoute).filter((route): route is TransitRoute => route !== undefined && !savedRoutes.includes(route.id)).slice(0, 2);

  return (
    <ScreenContainer className="flex-1">
      <FlatList
        data={saved}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<View><Text style={styles.kicker}>YOUR COMMUTE</Text><Text style={styles.title}>Saved routes</Text><Text style={styles.subtitle}>Keep your everyday buses one tap away.</Text></View>}
        renderItem={({ item }) => <SavedRouteCard route={item} onRemove={() => toggleSavedRoute(item.id)} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><MaterialIcons name="bookmark-border" size={30} color="#1479E8" /></View>
            <Text style={styles.emptyTitle}>No routes saved yet</Text>
            <Text style={styles.emptyCopy}>Save a route from its details screen and its next arrival will appear here.</Text>
            <Pressable onPress={() => router.push("/search" as never)} style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}><Text style={styles.emptyButtonText}>Explore routes</Text></Pressable>
          </View>
        }
        ListFooterComponent={recent.length ? <View style={styles.recent}><SectionHeading title="Recently viewed" />{recent.map((route) => <RecentRoute key={route.id} route={route} />)}</View> : null}
      />
    </ScreenContainer>
  );
}

function SavedRouteCard({ route, onRemove }: { route: TransitRoute; onRemove: () => void }) {
  const next = getRouteVehicles(route.id)[0];
  const stop = getStop(next?.nextStopId);
  return (
    <Pressable onPress={() => router.push(`/route/${route.id}` as never)} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.cardTop}><View style={styles.routeRow}><RouteBadge route={route} /><View style={styles.routeText}><Text style={styles.routeName}>{route.name}</Text><Text style={styles.routeHindi}>{route.nameHindi}</Text></View></View><Pressable hitSlop={10} onPress={onRemove}><MaterialIcons name="bookmark" size={22} color="#1479E8" /></Pressable></View>
      <View style={styles.cardDivider} />
      {next && stop ? <View style={styles.nextRow}><View><Text style={styles.nextLabel}>NEXT ARRIVAL</Text><Text style={styles.nextStop}>{stop.name}</Text></View><Text style={styles.nextTime}>{next.minutesAway} min</Text></View> : <Text style={styles.noVehicle}>No active demo vehicle on this route</Text>}
    </Pressable>
  );
}

function RecentRoute({ route }: { route: TransitRoute }) {
  return <Pressable onPress={() => router.push(`/route/${route.id}` as never)} style={({ pressed }) => [styles.recentItem, pressed && styles.pressed]}><RouteBadge route={route} compact /><Text numberOfLines={1} style={styles.recentName}>{route.name}</Text><MaterialIcons name="chevron-right" size={21} color="#9FB3C8" /></Pressable>;
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 32, flexGrow: 1 },
  kicker: { color: "#52708D", letterSpacing: 1.2, fontWeight: "800", fontSize: 11, marginTop: 8 },
  title: { color: "#102A43", fontSize: 28, fontWeight: "800", letterSpacing: -0.6, marginTop: 7 },
  subtitle: { color: "#627D98", fontSize: 15, lineHeight: 21, marginTop: 6, marginBottom: 22 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E8EFF5", padding: 15, marginBottom: 12 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  routeRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 11 },
  routeText: { flex: 1 }, routeName: { color: "#243B53", fontWeight: "800", fontSize: 14, lineHeight: 18 }, routeHindi: { color: "#829AB1", fontWeight: "600", fontSize: 12, marginTop: 3 },
  cardDivider: { height: 1, backgroundColor: "#EDF2F7", marginVertical: 14 },
  nextRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, nextLabel: { color: "#829AB1", fontWeight: "800", fontSize: 10, letterSpacing: 0.7 }, nextStop: { color: "#102A43", fontWeight: "800", fontSize: 15, marginTop: 4 }, nextTime: { color: "#1479E8", fontSize: 18, fontWeight: "800" },
  noVehicle: { color: "#627D98", fontSize: 13, fontWeight: "600" },
  empty: { alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: "#E8EFF5", padding: 28, marginTop: 12 }, emptyIcon: { width: 60, height: 60, borderRadius: 20, justifyContent: "center", alignItems: "center", backgroundColor: "#EDF6FF" }, emptyTitle: { color: "#102A43", fontWeight: "800", fontSize: 18, marginTop: 16 }, emptyCopy: { color: "#627D98", fontSize: 14, textAlign: "center", lineHeight: 20, marginTop: 7 }, emptyButton: { backgroundColor: "#1479E8", borderRadius: 13, paddingHorizontal: 16, paddingVertical: 12, marginTop: 20 }, emptyButtonText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  recent: { marginTop: 28 }, recentItem: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: "#FFFFFF", borderRadius: 14, padding: 12, marginBottom: 9, borderWidth: 1, borderColor: "#E8EFF5" }, recentName: { flex: 1, color: "#243B53", fontWeight: "700", fontSize: 14 }, pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] },
});
