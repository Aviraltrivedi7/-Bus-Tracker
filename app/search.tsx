import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router } from "expo-router";
import * as Linking from "expo-linking";
import * as Location from "expo-location";
import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, Alert, FlatList, PanResponder, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { RouteBadge } from "@/components/transit-ui";
import { formatDistanceMeters } from "@/lib/nearest-live-bus";
import { getNearbySavedStops, type NearbySavedStop } from "@/lib/nearby-saved-stops";
import { getFavouriteEndpointTargets } from "@/lib/proximity-alerts";
import { getRoute, findRoutes, findStops, PORTAL_ROUTE_CODES, type StopDirectoryEntry, type TransitRoute } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import { trpc } from "@/lib/trpc";
import { getWalkingDirectionsUrls } from "@/lib/walking-directions";

type SearchItem = { kind: "stop"; value: StopDirectoryEntry } | { kind: "route"; value: TransitRoute };
type RiderLocation = { latitude: number; longitude: number };
type LiveRouteCode = (typeof PORTAL_ROUTE_CODES)[number];

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const [riderLocation, setRiderLocation] = useState<RiderLocation | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [nearbyMessage, setNearbyMessage] = useState<string | null>(null);
  const { favoriteStops, favoriteStopNicknames, pinnedRouteIds, togglePinnedRoute, reorderPinnedRoutes, nearbyMarkerRadiusMeters } = useTransitStore();

  const items = useMemo<SearchItem[]>(() => {
    const matchingStops = findStops(query).map((value) => ({ kind: "stop" as const, value }));
    const matchingRoutes = findRoutes(query).map((value) => ({ kind: "route" as const, value }));
    return query ? [...matchingStops, ...matchingRoutes] : matchingRoutes;
  }, [query]);
  const pinnedRoutes = useMemo(() => pinnedRouteIds.map((routeId) => getRoute(routeId)).filter((route): route is TransitRoute => Boolean(route)), [pinnedRouteIds]);
  const favouriteTargets = useMemo(() => getFavouriteEndpointTargets(favoriteStops), [favoriteStops]);
  const liveRouteCodes = useMemo(() => [...new Set(favouriteTargets.map((target) => target.routeCode).filter((routeCode): routeCode is LiveRouteCode => (PORTAL_ROUTE_CODES as readonly string[]).includes(routeCode)))], [favouriteTargets]);
  const nearbyQuery = trpc.transit.liveBatch.useQuery({ routeCodes: liveRouteCodes.length ? liveRouteCodes : ["KE1"] }, { enabled: Boolean(riderLocation) && liveRouteCodes.length > 0, refetchInterval: 30_000 });
  const nearbySavedStops = useMemo(() => getNearbySavedStops({ riderLocation, favouriteStopIds: favoriteStops, favouriteStopNicknames: favoriteStopNicknames, snapshots: nearbyQuery.data ?? [], radiusMeters: nearbyMarkerRadiusMeters }), [favoriteStops, favoriteStopNicknames, nearbyMarkerRadiusMeters, nearbyQuery.data, riderLocation]);

  const openStop = (stop: StopDirectoryEntry) => router.push(`/stop/${stop.id}` as never);
  const openRoute = (route: TransitRoute) => router.push(`/route/${route.id}` as never);
  const locateNearbySavedStops = async () => {
    if (isLocating) return;
    setIsLocating(true);
    setNearbyMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setNearbyMessage("Location permission was not granted. Enable it in phone settings to find nearby saved stops.");
        return;
      }
      if (!await Location.hasServicesEnabledAsync()) {
        setNearbyMessage("Turn on device location services, then try again.");
        return;
      }
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setRiderLocation({ latitude: location.coords.latitude, longitude: location.coords.longitude });
    } catch {
      setNearbyMessage("Current location could not be obtained. Move to an area with a clearer GPS signal and try again.");
    } finally {
      setIsLocating(false);
    }
  };
  const openWalkingDirections = async (stop: NearbySavedStop) => {
    const platform = Platform.OS === "ios" || Platform.OS === "android" ? Platform.OS : "web";
    const { primaryUrl, fallbackUrl } = getWalkingDirectionsUrls(platform, stop, stop.title);
    try {
      await Linking.openURL(primaryUrl);
    } catch {
      try {
        await Linking.openURL(fallbackUrl);
      } catch {
        Alert.alert("Directions unavailable", "No maps app could be opened on this device.");
      }
    }
  };

  return <ScreenContainer className="flex-1" edges={["top", "bottom", "left", "right"]}>
    <FlatList
      data={items}
      keyExtractor={(item) => `${item.kind}-${item.value.id}`}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<View><View style={styles.topRow}><Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={({ pressed }) => [styles.back, pressed && styles.pressed]}><MaterialIcons name="arrow-back" size={22} color="#102A43" /></Pressable><Text style={styles.title}>Find buses by stop</Text></View><View style={styles.searchBox}><MaterialIcons name="search" size={21} color="#52708D" /><TextInput value={query} onChangeText={setQuery} autoFocus placeholder="Stop name, route or endpoint" placeholderTextColor="#829AB1" returnKeyType="search" style={styles.input} /><Pressable accessibilityLabel="Clear search" onPress={() => setQuery("")} hitSlop={8}>{query ? <MaterialIcons name="close" size={19} color="#829AB1" /> : null}</Pressable></View>{!query && pinnedRoutes.length ? <PinnedRoutes items={pinnedRoutes} onOpen={openRoute} onReorder={reorderPinnedRoutes} /> : null}{!query && favoriteStops.length ? <NearbySavedStopsSection items={nearbySavedStops} hasLocation={Boolean(riderLocation)} isLocating={isLocating} isRefreshing={nearbyQuery.isFetching} message={nearbyMessage} radiusMeters={nearbyMarkerRadiusMeters} onLocate={locateNearbySavedStops} onOpen={(stop) => router.push(`/stop/${stop.id}` as never)} onDirections={openWalkingDirections} /> : null}<Text style={styles.resultLabel}>{query ? `${items.length} matching stop or route${items.length === 1 ? "" : "s"}` : "Browse imported Kanpur routes and schedules"}</Text></View>}
      renderItem={({ item }) => item.kind === "stop" ? <StopResult stop={item.value} onPress={() => openStop(item.value)} /> : <RouteResult route={item.value} isPinned={pinnedRouteIds.includes(item.value.id)} onPress={() => openRoute(item.value)} onTogglePin={() => togglePinnedRoute(item.value.id)} />}
      ListEmptyComponent={<View style={styles.empty}><MaterialIcons name="search-off" size={30} color="#829AB1" /><Text style={styles.emptyTitle}>No imported stop found</Text><Text style={styles.emptyCopy}>Try PSIT, Rawatpur, Ghanta Ghar, IIT, Jajmau, or Bithoor.</Text></View>}
    />
  </ScreenContainer>;
}

function PinnedRoutes({ items, onOpen, onReorder }: { items: TransitRoute[]; onOpen: (route: TransitRoute) => void; onReorder: (routeIds: string[]) => void }) {
  const moveRoute = (fromIndex: number, toIndex: number) => {
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(Math.max(0, Math.min(next.length, toIndex)), 0, moved);
    onReorder(next.map((route) => route.id));
  };
  return <View style={styles.section}><View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Pinned routes</Text><Text style={styles.sectionHint}>Drag ≡ to reorder</Text></View>{items.map((item, index) => <DraggablePinnedRoute key={item.id} item={item} index={index} count={items.length} onOpen={() => onOpen(item)} onMove={moveRoute} />)}</View>;
}

function DraggablePinnedRoute({ item, index, count, onOpen, onMove }: { item: TransitRoute; index: number; count: number; onOpen: () => void; onMove: (fromIndex: number, toIndex: number) => void }) {
  const translateY = useRef(new Animated.Value(0)).current;
  const [isDragging, setIsDragging] = useState(false);
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 3,
    onPanResponderGrant: () => setIsDragging(true),
    onPanResponderMove: (_event, gesture) => translateY.setValue(gesture.dy),
    onPanResponderRelease: (_event, gesture) => {
      const targetIndex = Math.max(0, Math.min(count - 1, index + Math.round(gesture.dy / 58)));
      if (targetIndex !== index) onMove(index, targetIndex);
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 240 }).start(() => setIsDragging(false));
    },
    onPanResponderTerminate: () => Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 240 }).start(() => setIsDragging(false)),
  }), [count, index, onMove, translateY]);
  return <Animated.View style={[interactionStyles.pinnedRow, isDragging && interactionStyles.pinnedRowDragging, { transform: [{ translateY }] }]}><View {...responder.panHandlers} accessibilityRole="adjustable" accessibilityLabel={`Drag ${item.number} to reorder pinned routes`} style={interactionStyles.dragHandle}><MaterialIcons name="drag-indicator" size={22} color="#A87217" /></View><Pressable accessibilityRole="button" accessibilityLabel={`Open pinned route ${item.name}`} onPress={onOpen} style={({ pressed }) => [interactionStyles.pinnedOpen, pressed && styles.pressed]}><View style={styles.pinnedIcon}><MaterialIcons name="star" size={16} color="#FFFFFF" /></View><View style={styles.pinnedCopy}><Text numberOfLines={1} style={styles.pinnedLabel}>{item.number}</Text><Text numberOfLines={1} style={styles.pinnedDetail}>{item.name}</Text></View></Pressable><View style={interactionStyles.pinMoveActions}><Pressable accessibilityLabel={`Move ${item.number} up`} disabled={index === 0} onPress={() => onMove(index, index - 1)} style={[interactionStyles.moveButton, index === 0 && interactionStyles.moveButtonDisabled]}><MaterialIcons name="keyboard-arrow-up" size={18} color="#8A5700" /></Pressable><Pressable accessibilityLabel={`Move ${item.number} down`} disabled={index === count - 1} onPress={() => onMove(index, index + 1)} style={[interactionStyles.moveButton, index === count - 1 && interactionStyles.moveButtonDisabled]}><MaterialIcons name="keyboard-arrow-down" size={18} color="#8A5700" /></Pressable></View></Animated.View>;
}

function NearbySavedStopsSection({ items, hasLocation, isLocating, isRefreshing, message, radiusMeters, onLocate, onOpen, onDirections }: { items: NearbySavedStop[]; hasLocation: boolean; isLocating: boolean; isRefreshing: boolean; message: string | null; radiusMeters: number; onLocate: () => void; onOpen: (stop: NearbySavedStop) => void; onDirections: (stop: NearbySavedStop) => void }) {
  const radiusLabel = radiusMeters < 1000 ? `${radiusMeters} m` : `${radiusMeters / 1000} km`;
  return <View style={styles.section}><View style={styles.sectionHeader}><View><Text style={styles.sectionTitle}>Nearby saved stops</Text><Text style={styles.sectionHint}>Published endpoint coordinates only</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Find nearby saved stops using my location" disabled={isLocating} onPress={onLocate} style={({ pressed }) => [styles.locateButton, isLocating && styles.locateButtonDisabled, pressed && styles.pressed]}>{isLocating ? <ActivityIndicator size="small" color="#1479E8" /> : <MaterialIcons name="my-location" size={16} color="#1479E8" />}<Text style={styles.locateText}>{isLocating ? "Finding…" : hasLocation ? "Update" : "Find"}</Text></Pressable></View>{message ? <Text style={styles.nearbyMessage}>{message}</Text> : null}{!hasLocation && !message ? <Text style={styles.nearbyMessage}>Use your foreground location to check favourite stops within the current {radiusLabel} discovery radius.</Text> : null}{hasLocation && isRefreshing ? <View style={styles.nearbyLoading}><ActivityIndicator size="small" color="#1479E8" /><Text style={styles.nearbyLoadingText}>Checking published live-route endpoints…</Text></View> : null}{hasLocation && !isRefreshing && !items.length ? <Text style={styles.nearbyMessage}>No saved stop endpoint is within {radiusLabel}, or a supporting public route path is not currently available.</Text> : null}{items.length ? <FlatList horizontal data={items} keyExtractor={(item) => item.id} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList} renderItem={({ item }) => <View style={styles.nearbyCard}><Pressable accessibilityRole="button" accessibilityLabel={`Open nearby saved stop ${item.title}`} onPress={() => onOpen(item)} style={({ pressed }) => [interactionStyles.nearbyOpen, pressed && styles.pressed]}><View style={styles.nearbyIcon}><MaterialIcons name="place" size={16} color="#FFFFFF" /></View><View style={styles.nearbyCopy}><Text numberOfLines={1} style={styles.nearbyLabel}>{item.title}</Text><Text numberOfLines={1} style={styles.nearbyDetail}>{formatDistanceMeters(item.distanceMeters)} · {item.detail.split(" · ")[0]}</Text></View></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Open walking directions to ${item.title}`} onPress={() => onDirections(item)} style={({ pressed }) => [interactionStyles.walkButton, pressed && styles.pressed]}><MaterialIcons name="directions-walk" size={16} color="#B94D2C" /><Text style={interactionStyles.walkButtonText}>Walk</Text></Pressable></View>} /> : null}</View>;
}

function StopResult({ stop, onPress }: { stop: StopDirectoryEntry; onPress: () => void }) { const liveRoutes = stop.routeLinks.filter((link) => link.category === "live-ebus").length; return <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}><View style={styles.stopIcon}><MaterialIcons name="place" size={21} color="#1479E8" /></View><View style={styles.cardCopy}><Text style={styles.stopName}>{stop.name}</Text><Text style={styles.stopMeta}>{stop.routeLinks.length} imported route{stop.routeLinks.length === 1 ? "" : "s"} · {liveRoutes ? `${liveRoutes} live portal route${liveRoutes === 1 ? "" : "s"}` : "published schedule"}</Text></View><MaterialIcons name="chevron-right" size={23} color="#9FB3C8" /></Pressable>; }
function RouteResult({ route, isPinned, onPress, onTogglePin }: { route: TransitRoute; isPinned: boolean; onPress: () => void; onTogglePin: () => void }) { return <View style={styles.routeCard}><Pressable accessibilityRole="button" accessibilityLabel={`Open route ${route.name}`} onPress={onPress} style={({ pressed }) => [styles.routePressable, pressed && styles.pressed]}><RouteBadge route={route} /><View style={styles.cardCopy}><Text style={styles.routeName}>{route.name}</Text><Text style={styles.routeHindi}>{route.nameHindi}</Text><Text style={styles.routeMeta}>{route.category === "live-ebus" ? "Live GPS route" : `${route.stops.length} published stops`}</Text></View></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`${isPinned ? "Unpin" : "Pin"} route ${route.name}`} accessibilityState={{ selected: isPinned }} onPress={onTogglePin} hitSlop={8} style={({ pressed }) => [styles.pinButton, isPinned && styles.pinButtonActive, pressed && styles.pressed]}><MaterialIcons name={isPinned ? "star" : "star-border"} size={20} color={isPinned ? "#FFFFFF" : "#1479E8"} /></Pressable></View>; }

const styles = StyleSheet.create({ content: { padding: 20, paddingBottom: 36 }, topRow: { flexDirection: "row", alignItems: "center", gap: 13, marginTop: 4, marginBottom: 20 }, back: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D9E2EC", alignItems: "center", justifyContent: "center" }, title: { color: "#102A43", fontSize: 22, fontWeight: "800" }, searchBox: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "#FFFFFF", borderRadius: 16, paddingHorizontal: 14, height: 54, borderWidth: 1, borderColor: "#B9DCF9" }, input: { flex: 1, height: "100%", color: "#102A43", fontSize: 15, fontWeight: "600" }, section: { marginTop: 20 }, sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 9 }, sectionTitle: { color: "#243B53", fontSize: 14, fontWeight: "900" }, sectionHint: { color: "#829AB1", fontSize: 10, fontWeight: "700", marginTop: 2 }, horizontalList: { gap: 9, paddingRight: 20 }, pinnedCard: { width: 208, flexDirection: "row", alignItems: "center", gap: 9, borderRadius: 14, padding: 10, backgroundColor: "#FFF7E6", borderWidth: 1, borderColor: "#F8D7A9" }, pinnedIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#E59A22" }, pinnedCopy: { flex: 1 }, pinnedLabel: { color: "#8A5700", fontSize: 12, fontWeight: "900" }, pinnedDetail: { color: "#7D682F", fontSize: 10, fontWeight: "700", marginTop: 3 }, locateButton: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 10, backgroundColor: "#EFF7FF", borderWidth: 1, borderColor: "#B9DCF9" }, locateButtonDisabled: { opacity: 0.7 }, locateText: { color: "#1479E8", fontSize: 11, fontWeight: "900" }, nearbyMessage: { color: "#627D98", fontSize: 11, lineHeight: 16, fontWeight: "700", backgroundColor: "#F4F9FD", borderRadius: 11, padding: 10 }, nearbyLoading: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 11, backgroundColor: "#F4F9FD" }, nearbyLoadingText: { color: "#376B9B", fontSize: 11, fontWeight: "800" }, nearbyCard: { width: 206, flexDirection: "row", alignItems: "center", gap: 9, borderRadius: 14, padding: 10, backgroundColor: "#FDEFEA", borderWidth: 1, borderColor: "#F3C8BA" }, nearbyIcon: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#DE6B48" }, nearbyCopy: { flex: 1 }, nearbyLabel: { color: "#7A321F", fontSize: 12, fontWeight: "900" }, nearbyDetail: { color: "#9B5B47", fontSize: 10, fontWeight: "700", marginTop: 3 }, resultLabel: { color: "#627D98", fontSize: 13, fontWeight: "700", marginVertical: 18 }, card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5", marginBottom: 10 }, routeCard: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5", marginBottom: 10, paddingRight: 7 }, routePressable: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }, pinButton: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#EDF6FF" }, pinButtonActive: { backgroundColor: "#E59A22" }, stopIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: "#EDF6FF", alignItems: "center", justifyContent: "center" }, cardCopy: { flex: 1 }, stopName: { color: "#243B53", fontSize: 14, lineHeight: 19, fontWeight: "800" }, stopMeta: { color: "#627D98", fontSize: 12, lineHeight: 18, marginTop: 4 }, routeName: { color: "#243B53", fontSize: 14, lineHeight: 19, fontWeight: "800" }, routeHindi: { color: "#829AB1", fontSize: 12, marginTop: 3 }, routeMeta: { color: "#1479E8", fontSize: 11, fontWeight: "800", marginTop: 7 }, empty: { alignItems: "center", padding: 30, backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E8EFF5", marginTop: 4 }, emptyTitle: { color: "#243B53", fontSize: 17, fontWeight: "800", marginTop: 12 }, emptyCopy: { color: "#627D98", fontSize: 13, textAlign: "center", lineHeight: 20, marginTop: 6 }, pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] } });
const interactionStyles = StyleSheet.create({ pinnedRow: { minHeight: 58, flexDirection: "row", alignItems: "center", borderRadius: 14, marginBottom: 8, backgroundColor: "#FFF7E6", borderWidth: 1, borderColor: "#F8D7A9" }, pinnedRowDragging: { zIndex: 5, elevation: 5, shadowColor: "#6B4B00", shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }, dragHandle: { width: 34, alignSelf: "stretch", alignItems: "center", justifyContent: "center" }, pinnedOpen: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 10 }, pinMoveActions: { flexDirection: "row", alignSelf: "stretch", alignItems: "center", paddingRight: 5 }, moveButton: { width: 27, height: 30, alignItems: "center", justifyContent: "center" }, moveButtonDisabled: { opacity: 0.28 }, nearbyOpen: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 }, walkButton: { flexDirection: "row", alignItems: "center", gap: 3, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 9, backgroundColor: "#FFF8F4" }, walkButtonText: { color: "#B94D2C", fontSize: 10, fontWeight: "900" } });
