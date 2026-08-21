import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { RouteBadge } from "@/components/transit-ui";
import { findRoutes, findStops, type StopDirectoryEntry, type TransitRoute } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import type { RecentSearch } from "@/lib/transit-preferences";

type SearchItem = { kind: "stop"; value: StopDirectoryEntry } | { kind: "route"; value: TransitRoute };

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const { recentSearches, recordRecentSearch, clearRecentSearches } = useTransitStore();
  const items = useMemo<SearchItem[]>(() => {
    const matchingStops = findStops(query).map((value) => ({ kind: "stop" as const, value }));
    const matchingRoutes = findRoutes(query).map((value) => ({ kind: "route" as const, value }));
    return query ? [...matchingStops, ...matchingRoutes] : matchingRoutes;
  }, [query]);

  const openStop = (stop: StopDirectoryEntry) => {
    recordRecentSearch({ id: stop.id, kind: "stop", label: stop.name, detail: `${stop.routeLinks.length} imported route${stop.routeLinks.length === 1 ? "" : "s"}` });
    router.push(`/stop/${stop.id}` as never);
  };
  const openRoute = (route: TransitRoute) => {
    recordRecentSearch({ id: route.id, kind: "route", label: route.name, detail: route.category === "live-ebus" ? "Live GPS route" : `${route.stops.length} published stops` });
    router.push(`/route/${route.id}` as never);
  };
  const openRecent = (entry: RecentSearch) => {
    recordRecentSearch(entry);
    router.push((entry.kind === "route" ? `/route/${entry.id}` : `/stop/${entry.id}`) as never);
  };

  return <ScreenContainer className="flex-1" edges={["top", "bottom", "left", "right"]}>
    <FlatList
      data={items}
      keyExtractor={(item) => `${item.kind}-${item.value.id}`}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<View><View style={styles.topRow}><Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={({ pressed }) => [styles.back, pressed && styles.pressed]}><MaterialIcons name="arrow-back" size={22} color="#102A43" /></Pressable><Text style={styles.title}>Find buses by stop</Text></View><View style={styles.searchBox}><MaterialIcons name="search" size={21} color="#52708D" /><TextInput value={query} onChangeText={setQuery} autoFocus placeholder="Stop name, route or endpoint" placeholderTextColor="#829AB1" returnKeyType="search" style={styles.input} /><Pressable accessibilityLabel="Clear search" onPress={() => setQuery("")} hitSlop={8}>{query ? <MaterialIcons name="close" size={19} color="#829AB1" /> : null}</Pressable></View>{!query && recentSearches.length ? <RecentSearchList items={recentSearches} onOpen={openRecent} onClear={clearRecentSearches} /> : null}<Text style={styles.resultLabel}>{query ? `${items.length} matching stop or route${items.length === 1 ? "" : "s"}` : "Browse imported Kanpur routes and schedules"}</Text></View>}
      renderItem={({ item }) => item.kind === "stop" ? <StopResult stop={item.value} onPress={() => openStop(item.value)} /> : <RouteResult route={item.value} onPress={() => openRoute(item.value)} />}
      ListEmptyComponent={<View style={styles.empty}><MaterialIcons name="search-off" size={30} color="#829AB1" /><Text style={styles.emptyTitle}>No imported stop found</Text><Text style={styles.emptyCopy}>Try PSIT, Rawatpur, Ghanta Ghar, IIT, Jajmau, or Bithoor.</Text></View>}
    />
  </ScreenContainer>;
}

function RecentSearchList({ items, onOpen, onClear }: { items: RecentSearch[]; onOpen: (entry: RecentSearch) => void; onClear: () => void }) {
  return <View style={styles.recentSection}><View style={styles.recentHeader}><Text style={styles.recentTitle}>Recent searches</Text><Pressable accessibilityRole="button" accessibilityLabel="Clear recent searches" onPress={onClear} hitSlop={8}><Text style={styles.clearText}>Clear</Text></Pressable></View><FlatList horizontal data={items} keyExtractor={(item) => `${item.kind}-${item.id}`} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentList} renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`Open recent ${item.kind}: ${item.label}`} onPress={() => onOpen(item)} style={({ pressed }) => [styles.recentCard, pressed && styles.pressed]}><View style={[styles.recentIcon, item.kind === "route" ? styles.routeRecentIcon : styles.stopRecentIcon]}><MaterialIcons name={item.kind === "route" ? "directions-bus" : "place"} size={16} color="#FFFFFF" /></View><View style={styles.recentCopy}><Text numberOfLines={1} style={styles.recentLabel}>{item.label}</Text><Text numberOfLines={1} style={styles.recentDetail}>{item.detail}</Text></View></Pressable>} /></View>;
}

function StopResult({ stop, onPress }: { stop: StopDirectoryEntry; onPress: () => void }) { const liveRoutes = stop.routeLinks.filter((link) => link.category === "live-ebus").length; return <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}><View style={styles.stopIcon}><MaterialIcons name="place" size={21} color="#1479E8" /></View><View style={styles.cardCopy}><Text style={styles.stopName}>{stop.name}</Text><Text style={styles.stopMeta}>{stop.routeLinks.length} imported route{stop.routeLinks.length === 1 ? "" : "s"} · {liveRoutes ? `${liveRoutes} live portal route${liveRoutes === 1 ? "" : "s"}` : "published schedule"}</Text></View><MaterialIcons name="chevron-right" size={23} color="#9FB3C8" /></Pressable>; }
function RouteResult({ route, onPress }: { route: TransitRoute; onPress: () => void }) { return <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}><RouteBadge route={route} /><View style={styles.cardCopy}><Text style={styles.routeName}>{route.name}</Text><Text style={styles.routeHindi}>{route.nameHindi}</Text><Text style={styles.routeMeta}>{route.category === "live-ebus" ? "Live GPS route" : `${route.stops.length} published stops`}</Text></View><MaterialIcons name="chevron-right" size={23} color="#9FB3C8" /></Pressable>; }

const styles = StyleSheet.create({ content: { padding: 20, paddingBottom: 36 }, topRow: { flexDirection: "row", alignItems: "center", gap: 13, marginTop: 4, marginBottom: 20 }, back: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D9E2EC", alignItems: "center", justifyContent: "center" }, title: { color: "#102A43", fontSize: 22, fontWeight: "800" }, searchBox: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "#FFFFFF", borderRadius: 16, paddingHorizontal: 14, height: 54, borderWidth: 1, borderColor: "#B9DCF9" }, input: { flex: 1, height: "100%", color: "#102A43", fontSize: 15, fontWeight: "600" }, recentSection: { marginTop: 20 }, recentHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 9 }, recentTitle: { color: "#243B53", fontSize: 14, fontWeight: "900" }, clearText: { color: "#1479E8", fontSize: 12, fontWeight: "900" }, recentList: { gap: 9, paddingRight: 20 }, recentCard: { width: 205, flexDirection: "row", alignItems: "center", gap: 9, borderRadius: 14, padding: 10, backgroundColor: "#F4F9FD", borderWidth: 1, borderColor: "#D8E9F8" }, recentIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" }, routeRecentIcon: { backgroundColor: "#1479E8" }, stopRecentIcon: { backgroundColor: "#DE6B48" }, recentCopy: { flex: 1 }, recentLabel: { color: "#243B53", fontSize: 12, fontWeight: "900" }, recentDetail: { color: "#627D98", fontSize: 10, fontWeight: "700", marginTop: 3 }, resultLabel: { color: "#627D98", fontSize: 13, fontWeight: "700", marginVertical: 18 }, card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5", marginBottom: 10 }, stopIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: "#EDF6FF", alignItems: "center", justifyContent: "center" }, cardCopy: { flex: 1 }, stopName: { color: "#243B53", fontSize: 14, lineHeight: 19, fontWeight: "800" }, stopMeta: { color: "#627D98", fontSize: 12, lineHeight: 18, marginTop: 4 }, routeName: { color: "#243B53", fontSize: 14, lineHeight: 19, fontWeight: "800" }, routeHindi: { color: "#829AB1", fontSize: 12, marginTop: 3 }, routeMeta: { color: "#1479E8", fontSize: 11, fontWeight: "800", marginTop: 7 }, empty: { alignItems: "center", padding: 30, backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E8EFF5", marginTop: 4 }, emptyTitle: { color: "#243B53", fontSize: 17, fontWeight: "800", marginTop: 12 }, emptyCopy: { color: "#627D98", fontSize: 13, textAlign: "center", lineHeight: 20, marginTop: 6 }, pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] } });
