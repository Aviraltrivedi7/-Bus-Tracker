import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, useLocalSearchParams } from "expo-router";
import * as Battery from "expo-battery";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";

import { LiveMap, type LiveMapHandle, type NearbyTransitMarker } from "@/components/live-map";
import { ScreenContainer } from "@/components/screen-container";
import { PrimaryButton, RouteBadge } from "@/components/transit-ui";
import { getRoute, PORTAL_ROUTE_CODES } from "@/lib/transit-data";
import { getNearbySavedTransitMarkers } from "@/lib/live-map-markers";
import { findNearestLiveBus, formatDistanceMeters } from "@/lib/nearest-live-bus";
import { useTransitStore } from "@/lib/transit-store";
import { trpc } from "@/lib/trpc";

function triggerHaptic(style: Haptics.ImpactFeedbackStyle) {
  if (Platform.OS !== "web") void Haptics.impactAsync(style);
}

export default function LiveRouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const route = getRoute(id);
  const routeCode = route?.portalCode as (typeof PORTAL_ROUTE_CODES)[number] | undefined;
  const [selectedBusNumber, setSelectedBusNumber] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isCentering, setIsCentering] = useState(false);
  const [isStartingAutoFollow, setIsStartingAutoFollow] = useState(false);
  const [isAutoFollowEnabled, setIsAutoFollowEnabled] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [selectedNearbyMarker, setSelectedNearbyMarker] = useState<NearbyTransitMarker | null>(null);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const mapRef = useRef<LiveMapHandle>(null);
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const { savedRoutes, favoriteStops, nearbyMarkerRadiusMeters } = useTransitStore();
  const live = trpc.transit.live.useQuery(
    { routeCode: routeCode ?? "KE1" },
    { enabled: Boolean(routeCode), refetchInterval: 30_000, refetchOnWindowFocus: true },
  );
  useEffect(() => () => {
    locationSubscriptionRef.current?.remove();
  }, []);
  useEffect(() => {
    if (Platform.OS === "web") return;
    let subscription: Battery.Subscription | undefined;
    let active = true;
    void (async () => {
      if (!await Battery.isAvailableAsync()) return;
      const level = await Battery.getBatteryLevelAsync();
      if (active && level >= 0) setBatteryLevel(level);
      subscription = Battery.addBatteryLevelListener(({ batteryLevel: nextLevel }) => {
        if (nextLevel >= 0) setBatteryLevel(nextLevel);
      });
    })();
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);
  const isBatteryLow = batteryLevel !== null && batteryLevel >= 0 && batteryLevel < 0.2;
  useEffect(() => {
    if (!isAutoFollowEnabled || !isBatteryLow) return;
    locationSubscriptionRef.current?.remove();
    locationSubscriptionRef.current = null;
    setIsAutoFollowEnabled(false);
    setLocationMessage(`Auto-follow paused to save battery (${Math.round((batteryLevel ?? 0) * 100)}%). It can be restarted above 20%.`);
  }, [batteryLevel, isAutoFollowEnabled, isBatteryLow]);

  if (!route || !routeCode) return <Unavailable />;

  const positions = live.data?.path.length ? live.data.path : live.data?.vehicles ?? [];
  const region = toRegion(positions);
  const selectedBus = live.data?.vehicles.find((vehicle) => vehicle.busNumber === selectedBusNumber);
  const isInitialLoading = live.isLoading && !live.data;
  const isRefreshing = live.isRefetching || (live.isFetching && Boolean(live.data));
  const gpsUpdatedAt = live.data ? new Date(live.data.fetchedAt) : null;
  const gpsUpdatedLabel = gpsUpdatedAt ? gpsUpdatedAt.toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "Waiting for GPS";
  const nearbyMarkers = getNearbySavedTransitMarkers({ riderLocation: userLocation, routeId: route.id, routeNumber: route.number, path: live.data?.path ?? [], savedRouteIds: savedRoutes, favouriteStopIds: favoriteStops, radiusMeters: nearbyMarkerRadiusMeters });
  const nearestLiveBus = findNearestLiveBus(userLocation, live.data?.vehicles ?? []);
  const selectedBusDistanceMeters = selectedBus ? findNearestLiveBus(userLocation, [selectedBus])?.distanceMeters ?? null : null;
  const statusText = isInitialLoading
    ? "Connecting to live portal…"
    : isRefreshing
      ? "Refreshing public GPS positions…"
      : live.data
        ? `${live.data.vehicles.length} live bus${live.data.vehicles.length === 1 ? "" : "es"} reported`
        : "Live data temporarily unavailable";
  const refreshLiveData = () => {
    void live.refetch();
  };
  const centerOnUser = async () => {
    if (isCentering) return;
    setIsCentering(true);
    setLocationMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocationMessage("Location permission was not granted. Enable it in phone settings to center the map on you.");
        return;
      }
      const locationServicesEnabled = await Location.hasServicesEnabledAsync();
      if (!locationServicesEnabled) {
        setLocationMessage("Turn on device location services, then try Center on Me again.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const nextLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setUserLocation(nextLocation);
      mapRef.current?.animateToRegion({ ...nextLocation, latitudeDelta: 0.025, longitudeDelta: 0.025 });
    } catch {
      setLocationMessage("Current location could not be obtained. Move to an area with a clearer GPS signal and try again.");
    } finally {
      setIsCentering(false);
    }
  };
  const stopAutoFollow = () => {
    locationSubscriptionRef.current?.remove();
    locationSubscriptionRef.current = null;
    setIsAutoFollowEnabled(false);
  };
  const toggleAutoFollow = async () => {
    if (isAutoFollowEnabled) {
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      stopAutoFollow();
      return;
    }
    if (isStartingAutoFollow) return;
    if (isBatteryLow) {
      setLocationMessage(`Auto-follow is paused below 20% battery (${Math.round((batteryLevel ?? 0) * 100)}%). Charge the device or use Center on Me.`);
      return;
    }
    setIsStartingAutoFollow(true);
    setLocationMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocationMessage("Location permission was not granted. Enable it in phone settings to use Auto-follow.");
        return;
      }
      if (!await Location.hasServicesEnabledAsync()) {
        setLocationMessage("Turn on device location services, then try Auto-follow again.");
        return;
      }
      locationSubscriptionRef.current?.remove();
      const initialPosition = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const initialLocation = { latitude: initialPosition.coords.latitude, longitude: initialPosition.coords.longitude };
      setUserLocation(initialLocation);
      mapRef.current?.animateToRegion({ ...initialLocation, latitudeDelta: 0.025, longitudeDelta: 0.025 }, 500);
      locationSubscriptionRef.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 8_000, distanceInterval: 20 }, (position) => {
        const nextLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setUserLocation(nextLocation);
        mapRef.current?.animateToRegion({ ...nextLocation, latitudeDelta: 0.025, longitudeDelta: 0.025 }, 500);
      });
      setIsAutoFollowEnabled(true);
      triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      setLocationMessage("Auto-follow could not start. Check device location services and try again.");
    } finally {
      setIsStartingAutoFollow(false);
    }
  };
  const shareSelectedBus = async () => {
    if (!selectedBus) return;
    await Share.share({ title: `${route.number} live bus`, message: `${route.number} bus ${selectedBus.busNumber} is currently at ${selectedBus.latitude.toFixed(5)}, ${selectedBus.longitude.toFixed(5)}. Live position source: Kanpur Smart City e-Bus portal. Open Bus Tracker Pro for the latest refresh.` });
  };
  const selectVehicle = (busNumber: string) => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBusNumber(busNumber);
  };
  const selectNearbyMarker = (marker: NearbyTransitMarker) => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    setSelectedNearbyMarker(marker);
  };

  return (
    <ScreenContainer className="flex-1" edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={({ pressed }) => [styles.back, pressed && styles.pressed]}><MaterialIcons name="arrow-back" size={22} color="#102A43" /></Pressable>
          <Text style={styles.topTitle}>Live bus tracker</Text>
          <View style={styles.topActions}><Pressable accessibilityRole="button" accessibilityLabel="Search routes and stops" onPress={() => router.push("/search" as never)} style={({ pressed }) => [styles.back, pressed && styles.pressed]}><MaterialIcons name="search" size={21} color="#1479E8" /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Refresh live GPS coordinates" disabled={live.isFetching} onPress={refreshLiveData} style={({ pressed }) => [styles.back, live.isFetching && styles.disabledButton, pressed && styles.pressed]}>{isRefreshing ? <ActivityIndicator size="small" color="#1479E8" /> : <MaterialIcons name="refresh" size={22} color="#1479E8" />}</Pressable></View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroRow}><RouteBadge route={route} /><View style={styles.heroCopy}><Text style={styles.heroKicker}>KANPUR SMART CITY E-BUS PORTAL</Text><Text style={styles.heroTitle}>{route.name}</Text></View></View>
          <View style={styles.state}><View style={[styles.stateDot, live.error && styles.stateDotError]} /><Text style={styles.stateText}>{statusText}</Text></View>
          <View style={locationStyles.refreshRow}><Pressable accessibilityRole="button" accessibilityLabel="Refresh current live GPS positions" disabled={live.isFetching} onPress={refreshLiveData} style={({ pressed }) => [styles.refreshButton, live.isFetching && styles.disabledRefreshButton, pressed && styles.pressed]}>{isRefreshing ? <ActivityIndicator size="small" color="#102A43" /> : <MaterialIcons name="refresh" size={17} color="#102A43" />}<Text style={styles.refreshButtonText}>{isRefreshing ? "Refreshing live GPS…" : "Refresh GPS"}</Text></Pressable><View style={locationStyles.freshnessBadge}><MaterialIcons name="schedule" size={14} color="#AFCFEF" /><Text style={locationStyles.freshnessText}>GPS updated {gpsUpdatedLabel}</Text></View></View>
        </View>

        <View style={styles.mapWrap}>
          {isInitialLoading ? <MapLoadingState /> : <><LiveMap ref={mapRef} path={live.data?.path ?? []} vehicles={live.data?.vehicles ?? []} region={region} selectedBusNumber={selectedBusNumber} onVehiclePress={selectVehicle} userLocation={userLocation} nearbyMarkers={nearbyMarkers} onNearbyMarkerPress={selectNearbyMarker} />{isRefreshing ? <View style={styles.refreshPill}><ActivityIndicator size="small" color="#1479E8" /><Text style={styles.refreshPillText}>Refreshing GPS…</Text></View> : null}{userLocation ? <View accessibilityLiveRegion="polite" style={locationStyles.nearestBusPill}><MaterialIcons name="directions-bus" size={17} color="#1479E8" /><View style={locationStyles.nearestBusCopy}><Text style={locationStyles.nearestBusKicker}>NEAREST LIVE BUS · STRAIGHT LINE</Text><Text style={locationStyles.nearestBusText}>{nearestLiveBus ? `${nearestLiveBus.busNumber} · ${formatDistanceMeters(nearestLiveBus.distanceMeters)} away` : "No live bus currently reported"}</Text></View></View> : null}<View style={locationStyles.mapActions}><Pressable accessibilityRole="button" accessibilityLabel="Center map on my current location" disabled={isCentering} onPress={centerOnUser} style={({ pressed }) => [locationStyles.centerButton, isCentering && locationStyles.centerButtonDisabled, pressed && styles.pressed]}>{isCentering ? <ActivityIndicator size="small" color="#1479E8" /> : <MaterialIcons name="my-location" size={18} color="#1479E8" />}<Text style={locationStyles.centerButtonText}>{isCentering ? "Locating…" : "Center on me"}</Text></Pressable><Pressable accessibilityRole="switch" accessibilityState={{ checked: isAutoFollowEnabled, disabled: isBatteryLow }} accessibilityLabel="Toggle foreground auto-follow for my location" disabled={isStartingAutoFollow || isBatteryLow} onPress={toggleAutoFollow} style={({ pressed }) => [locationStyles.autoFollowButton, isAutoFollowEnabled && locationStyles.autoFollowButtonActive, (isStartingAutoFollow || isBatteryLow) && locationStyles.centerButtonDisabled, pressed && styles.pressed]}>{isStartingAutoFollow ? <ActivityIndicator size="small" color="#1479E8" /> : <MaterialIcons name={isAutoFollowEnabled ? "gps-fixed" : "gps-not-fixed"} size={18} color={isAutoFollowEnabled ? "#FFFFFF" : "#1479E8"} />}<Text style={[locationStyles.centerButtonText, isAutoFollowEnabled && locationStyles.autoFollowText]}>{isStartingAutoFollow ? "Starting…" : isAutoFollowEnabled ? "Following you" : isBatteryLow ? "Battery paused" : "Auto-follow"}</Text></Pressable></View></>}
        </View>
        {locationMessage ? <View style={locationStyles.locationMessage}><MaterialIcons name="location-off" size={17} color="#7D540E" /><Text style={locationStyles.locationMessageText}>{locationMessage}</Text></View> : null}
        {isAutoFollowEnabled ? <View style={locationStyles.followNotice}><View style={locationStyles.followDot} /><Text style={locationStyles.followNoticeText}>Foreground auto-follow is active. It stops when you turn it off or leave this screen.</Text></View> : null}
        {isBatteryLow ? <View style={locationStyles.batteryNotice}><MaterialIcons name="battery-alert" size={17} color="#9A6700" /><Text style={locationStyles.batteryNoticeText}>Battery is {Math.round((batteryLevel ?? 0) * 100)}%. Auto-follow stays paused below 20% to reduce location use.</Text></View> : null}
        <NearbyMarkerSheet marker={selectedNearbyMarker} onClose={() => setSelectedNearbyMarker(null)} />

        {selectedBus ? <SelectedBusCard bus={selectedBus} distanceMeters={selectedBusDistanceMeters} hasRiderLocation={Boolean(userLocation)} onClose={() => setSelectedBusNumber(null)} onShare={shareSelectedBus} /> : <View style={styles.tapHint}><MaterialIcons name="touch-app" size={18} color="#1479E8" /><Text style={styles.tapHintText}>Tap any bus icon on the map to see its live details.</Text></View>}

        <Text style={styles.sectionTitle}>Live vehicles</Text>
        {live.error ? <ErrorState onRetry={refreshLiveData} /> : live.data?.vehicles.length ? <View style={styles.vehicleList}>{live.data.vehicles.map((vehicle) => <View style={styles.vehicle} key={vehicle.busNumber}><View style={styles.busIcon}><MaterialIcons name="directions-bus" size={21} color="#1479E8" /></View><View style={styles.vehicleCopy}><Text style={styles.vehicleName}>{vehicle.busNumber}</Text><Text style={styles.vehicleDetail}>Current GPS position · {vehicle.latitude.toFixed(5)}, {vehicle.longitude.toFixed(5)}</Text></View><View style={styles.liveTag}><View style={styles.liveTagDot} /><Text style={styles.liveTagText}>Live</Text></View></View>)}</View> : isInitialLoading ? <VehicleLoadingState /> : <EmptyVehicleState />}
        <View style={styles.disclaimer}><MaterialIcons name="info-outline" size={18} color="#52708D" /><Text style={styles.disclaimerText}>The public portal provides live vehicle coordinates and route paths. It does not provide a current fare, occupancy, or stop-by-stop ETA, so this app does not estimate them.</Text></View>
        {live.data ? <Text style={styles.updated}>Last refreshed {new Date(live.data.fetchedAt).toLocaleTimeString()}</Text> : null}
        <PrimaryButton icon="route" label="View route details" secondary onPress={() => router.replace(`/route/${route.id}` as never)} style={styles.detailsButton} />
      </ScrollView>
    </ScreenContainer>
  );
}

function MapLoadingState() { return <View style={styles.mapLoading}><ActivityIndicator size="large" color="#1479E8" /><Text style={styles.mapLoadingTitle}>Loading live GPS positions</Text><Text style={styles.mapLoadingCopy}>Connecting to the public Kanpur e-Bus portal.</Text><View style={styles.skeletonGroup}><View style={[styles.skeletonLine, styles.skeletonWide]} /><View style={styles.skeletonLine} /><View style={[styles.skeletonLine, styles.skeletonShort]} /></View></View>; }
function VehicleLoadingState() { return <View style={styles.empty}><ActivityIndicator color="#1479E8" /><Text style={styles.emptyTitle}>Fetching active buses</Text><Text style={styles.emptyCopy}>The live vehicle list will appear when the public portal responds.</Text></View>; }
function toRegion(points: { latitude: number; longitude: number }[]) { if (!points.length) return { latitude: 26.4499, longitude: 80.3319, latitudeDelta: 0.12, longitudeDelta: 0.12 }; const latitudes = points.map((point) => point.latitude); const longitudes = points.map((point) => point.longitude); const minLat = Math.min(...latitudes); const maxLat = Math.max(...latitudes); const minLng = Math.min(...longitudes); const maxLng = Math.max(...longitudes); return { latitude: (minLat + maxLat) / 2, longitude: (minLng + maxLng) / 2, latitudeDelta: Math.max(0.04, (maxLat - minLat) * 1.4), longitudeDelta: Math.max(0.04, (maxLng - minLng) * 1.4) }; }
function EmptyVehicleState() { return <View style={styles.empty}><MaterialIcons name="directions-bus" size={28} color="#829AB1" /><Text style={styles.emptyTitle}>No active buses reported</Text><Text style={styles.emptyCopy}>The portal is reachable but did not return a currently active vehicle for this route.</Text></View>; }
function ErrorState({ onRetry }: { onRetry: () => void }) { return <View style={styles.empty}><MaterialIcons name="cloud-off" size={28} color="#829AB1" /><Text style={styles.emptyTitle}>Live portal unavailable</Text><Text style={styles.emptyCopy}>The official public portal did not respond. Try refreshing in a moment.</Text><Pressable onPress={onRetry} style={({ pressed }) => [styles.retry, pressed && styles.pressed]}><Text style={styles.retryText}>Retry now</Text></Pressable></View>; }
function SelectedBusCard({ bus, distanceMeters, hasRiderLocation, onClose, onShare }: { bus: { busNumber: string; latitude: number; longitude: number }; distanceMeters: number | null; hasRiderLocation: boolean; onClose: () => void; onShare: () => void }) { return <View style={styles.selectedCard}><View style={styles.selectedHeader}><View style={styles.selectedIcon}><MaterialIcons name="directions-bus" size={22} color="#1479E8" /></View><View style={styles.selectedCopy}><Text style={styles.selectedKicker}>SELECTED LIVE BUS</Text><Text style={styles.selectedTitle}>{bus.busNumber}</Text></View><Pressable accessibilityLabel="Close selected live-bus details" onPress={onClose} hitSlop={9}><MaterialIcons name="close" size={20} color="#52708D" /></Pressable></View><View style={styles.selectedDivider} /><View style={styles.detailRow}><MaterialIcons name="near-me" size={17} color="#1479E8" /><View style={styles.detailCopy}><Text style={styles.detailLabel}>LIVE DISTANCE FROM YOU</Text><Text style={styles.detailText}>{distanceMeters !== null ? `${formatDistanceMeters(distanceMeters)} straight-line distance from your current location` : hasRiderLocation ? "Distance is temporarily unavailable." : "Use Center on me or Auto-follow to show this distance."}</Text></View></View><View style={styles.detailRow}><MaterialIcons name="my-location" size={17} color="#1479E8" /><Text style={styles.detailText}>Position: {bus.latitude.toFixed(5)}, {bus.longitude.toFixed(5)}</Text></View><View style={styles.detailRow}><MaterialIcons name="place" size={17} color="#829AB1" /><View style={styles.detailCopy}><Text style={styles.detailLabel}>NEXT STOP</Text><Text style={styles.detailText}>Not published by the public live portal</Text></View></View><Pressable accessibilityRole="button" accessibilityLabel="Share selected live-bus location" onPress={onShare} style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}><MaterialIcons name="share" size={18} color="#1479E8" /><Text style={styles.shareButtonText}>Share live location</Text></Pressable><Text style={styles.selectedHint}>Shares only the selected bus number, current coordinates, and source—never device identifiers. No next-stop ETA is inferred.</Text></View>; }
function NearbyMarkerSheet({ marker, onClose }: { marker: NearbyTransitMarker | null; onClose: () => void }) { if (!marker) return null; const isFavouriteStop = marker.kind === "favourite-stop"; return <Modal transparent animationType="slide" visible onRequestClose={onClose}><View style={sheetStyles.backdrop}><Pressable style={sheetStyles.backdropTap} onPress={onClose} /><View style={sheetStyles.sheet}><View style={sheetStyles.handle} /><View style={sheetStyles.header}><View style={[sheetStyles.markerIcon, isFavouriteStop ? sheetStyles.stopIcon : sheetStyles.routeIcon]}><MaterialIcons name={isFavouriteStop ? "star" : "bookmark"} size={20} color="#FFFFFF" /></View><View style={sheetStyles.headerCopy}><Text style={sheetStyles.kicker}>{isFavouriteStop ? "NEARBY FAVOURITE STOP" : "NEARBY SAVED ROUTE"}</Text><Text style={sheetStyles.title}>{marker.title}</Text></View><Pressable accessibilityLabel="Close nearby marker details" onPress={onClose} hitSlop={10}><MaterialIcons name="close" size={22} color="#52708D" /></Pressable></View><Text style={sheetStyles.detail}>{marker.detail}</Text><View style={sheetStyles.sourceRow}><MaterialIcons name="verified" size={16} color="#1479E8" /><Text style={sheetStyles.sourceText}>Marker uses a published public live-route endpoint coordinate.</Text></View><Text style={sheetStyles.coordinate}>Coordinate: {marker.latitude.toFixed(5)}, {marker.longitude.toFixed(5)}</Text><Pressable onPress={() => { onClose(); router.push((isFavouriteStop && marker.stopId ? `/stop/${marker.stopId}` : `/route/${marker.routeId}`) as never); }} style={({ pressed }) => [sheetStyles.primaryAction, pressed && styles.pressed]}><MaterialIcons name={isFavouriteStop ? "place" : "route"} size={18} color="#FFFFFF" /><Text style={sheetStyles.primaryActionText}>{isFavouriteStop ? "Open stop details" : "Open route details"}</Text></Pressable></View></View></Modal>; }
function Unavailable() { return <ScreenContainer className="items-center justify-center p-6" edges={["top", "bottom", "left", "right"]}><MaterialIcons name="near-me-disabled" size={36} color="#829AB1" /><Text style={styles.emptyTitle}>Live tracking unavailable</Text><Text style={styles.emptyCopy}>This published timetable route does not have a matching public live-location feed.</Text><PrimaryButton label="Browse routes" onPress={() => router.replace("/search" as never)} style={styles.detailsButton} /></ScreenContainer>; }

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 38 }, topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 }, topActions: { flexDirection: "row", alignItems: "center", gap: 8 }, back: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D9E2EC", alignItems: "center", justifyContent: "center" }, disabledButton: { opacity: 0.55 }, topTitle: { color: "#102A43", fontSize: 16, fontWeight: "800" }, hero: { borderRadius: 21, backgroundColor: "#102A43", padding: 17, marginTop: 21 }, heroRow: { flexDirection: "row", alignItems: "center", gap: 11 }, heroCopy: { flex: 1 }, heroKicker: { color: "#AFCFEF", fontWeight: "800", fontSize: 10, letterSpacing: 0.7 }, heroTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginTop: 4 }, state: { flexDirection: "row", gap: 7, alignItems: "center", marginTop: 15 }, stateDot: { width: 8, height: 8, borderRadius: 5, backgroundColor: "#39C98A" }, stateDotError: { backgroundColor: "#F5B55D" }, stateText: { color: "#D5F5E6", fontWeight: "700", fontSize: 12, flex: 1 }, refreshButton: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7, marginTop: 14, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#E1F0FF" }, disabledRefreshButton: { opacity: 0.7 }, refreshButtonText: { color: "#102A43", fontSize: 12, fontWeight: "900" }, mapWrap: { height: 292, borderRadius: 20, overflow: "hidden", marginTop: 14, backgroundColor: "#E8F3FB", position: "relative" }, mapLoading: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: "#F4F9FD" }, mapLoadingTitle: { color: "#243B53", fontSize: 15, fontWeight: "800", marginTop: 13 }, mapLoadingCopy: { color: "#627D98", fontSize: 12, marginTop: 5, textAlign: "center" }, skeletonGroup: { width: "100%", gap: 8, marginTop: 20 }, skeletonLine: { height: 9, borderRadius: 9, backgroundColor: "#DDEBF7", width: "72%" }, skeletonWide: { width: "100%" }, skeletonShort: { width: "48%" }, refreshPill: { position: "absolute", right: 12, top: 12, flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.94)", borderWidth: 1, borderColor: "#CDE5FF" }, refreshPillText: { color: "#1479E8", fontSize: 11, fontWeight: "800" }, selectedCard: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#B9DCF9", borderRadius: 18, padding: 14, marginTop: 12 }, selectedHeader: { flexDirection: "row", alignItems: "center", gap: 10 }, selectedIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#EDF6FF", alignItems: "center", justifyContent: "center" }, selectedCopy: { flex: 1 }, selectedKicker: { color: "#52708D", fontSize: 10, fontWeight: "800", letterSpacing: 0.8 }, selectedTitle: { color: "#102A43", fontSize: 16, fontWeight: "800", marginTop: 2 }, selectedDivider: { height: 1, backgroundColor: "#E8EFF5", marginVertical: 12 }, detailRow: { flexDirection: "row", gap: 8, alignItems: "flex-start", marginTop: 8 }, detailCopy: { flex: 1 }, detailLabel: { color: "#829AB1", fontWeight: "800", letterSpacing: 0.6, fontSize: 10 }, detailText: { color: "#52708D", fontSize: 12, lineHeight: 18, fontWeight: "600" }, shareButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderWidth: 1, borderColor: "#B9DCF9", backgroundColor: "#EFF7FF", borderRadius: 12, paddingVertical: 10, marginTop: 13 }, shareButtonText: { color: "#1479E8", fontSize: 12, fontWeight: "800" }, selectedHint: { color: "#829AB1", fontSize: 11, lineHeight: 16, marginTop: 12 }, tapHint: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, backgroundColor: "#EFF7FF", padding: 12, marginTop: 12 }, tapHintText: { color: "#376B9B", fontWeight: "700", fontSize: 12 }, sectionTitle: { color: "#102A43", fontSize: 19, fontWeight: "800", marginTop: 26, marginBottom: 12 }, vehicleList: { gap: 9 }, vehicle: { flexDirection: "row", gap: 11, alignItems: "center", padding: 13, borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5" }, busIcon: { width: 39, height: 39, borderRadius: 12, backgroundColor: "#EDF6FF", alignItems: "center", justifyContent: "center" }, vehicleCopy: { flex: 1 }, vehicleName: { color: "#243B53", fontSize: 14, fontWeight: "800" }, vehicleDetail: { color: "#829AB1", fontSize: 11, lineHeight: 16, marginTop: 3 }, liveTag: { flexDirection: "row", gap: 5, alignItems: "center", paddingHorizontal: 7, paddingVertical: 5, borderRadius: 7, backgroundColor: "#EAF9F1" }, liveTagDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#1C9A65" }, liveTagText: { color: "#1C7B52", fontSize: 10, fontWeight: "800" }, empty: { alignItems: "center", padding: 26, backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E8EFF5" }, emptyTitle: { color: "#243B53", fontSize: 17, fontWeight: "800", marginTop: 10 }, emptyCopy: { color: "#627D98", fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 5 }, retry: { backgroundColor: "#1479E8", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 11, marginTop: 14 }, retryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" }, disclaimer: { flexDirection: "row", gap: 9, borderRadius: 15, backgroundColor: "#F3F7FA", padding: 13, marginTop: 17 }, disclaimerText: { flex: 1, color: "#52708D", fontSize: 12, lineHeight: 18, fontWeight: "600" }, updated: { color: "#829AB1", fontSize: 11, fontWeight: "700", textAlign: "center", marginTop: 12 }, detailsButton: { marginTop: 18 }, pressed: { opacity: 0.74, transform: [{ scale: 0.985 }] },
});

const locationStyles = StyleSheet.create({
  refreshRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 9, marginTop: 14 },
  freshnessBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(175,207,239,0.35)", maxWidth: "64%" },
  freshnessText: { color: "#D5E8F8", fontSize: 10, fontWeight: "800", flexShrink: 1 },
  mapActions: { position: "absolute", right: 12, bottom: 12, gap: 8, alignItems: "flex-end" },
  nearestBusPill: { position: "absolute", left: 12, top: 12, right: 12, maxWidth: "76%", flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.96)", borderWidth: 1, borderColor: "#CDE5FF" },
  nearestBusCopy: { flex: 1 },
  nearestBusKicker: { color: "#52708D", fontSize: 9, letterSpacing: 0.45, fontWeight: "900" },
  nearestBusText: { color: "#102A43", fontSize: 12, fontWeight: "900", marginTop: 2 },
  centerButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.96)", borderWidth: 1, borderColor: "#CDE5FF" },
  centerButtonDisabled: { opacity: 0.72 },
  centerButtonText: { color: "#1479E8", fontSize: 11, fontWeight: "900" },
  autoFollowButton: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.96)", borderWidth: 1, borderColor: "#CDE5FF" },
  autoFollowButtonActive: { backgroundColor: "#1479E8", borderColor: "#1479E8" },
  autoFollowText: { color: "#FFFFFF" },
  locationMessage: { flexDirection: "row", gap: 8, padding: 12, marginTop: 12, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#F8D7A9", borderRadius: 14 },
  locationMessageText: { flex: 1, color: "#7D540E", fontSize: 12, lineHeight: 18, fontWeight: "600" },
  followNotice: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, marginTop: 10, borderRadius: 12, backgroundColor: "#EAF9F1" },
  followDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#1C9A65" },
  followNoticeText: { flex: 1, color: "#1C7B52", fontSize: 11, lineHeight: 16, fontWeight: "700" },
  batteryNotice: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, marginTop: 10, borderRadius: 12, backgroundColor: "#FFF7E6", borderWidth: 1, borderColor: "#F8D7A9" },
  batteryNoticeText: { flex: 1, color: "#8A5A00", fontSize: 11, lineHeight: 16, fontWeight: "700" },
});

const sheetStyles = StyleSheet.create({ backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(16,42,67,0.38)" }, backdropTap: { flex: 1 }, sheet: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingBottom: 30, paddingTop: 10 }, handle: { alignSelf: "center", width: 38, height: 4, borderRadius: 4, backgroundColor: "#CBD7E3", marginBottom: 17 }, header: { flexDirection: "row", alignItems: "center", gap: 11 }, markerIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" }, routeIcon: { backgroundColor: "#6857CE" }, stopIcon: { backgroundColor: "#DE6B48" }, headerCopy: { flex: 1 }, kicker: { color: "#52708D", letterSpacing: 0.8, fontWeight: "900", fontSize: 10 }, title: { color: "#102A43", fontSize: 17, fontWeight: "900", marginTop: 3 }, detail: { color: "#526D82", fontSize: 13, lineHeight: 19, marginTop: 17 }, sourceRow: { flexDirection: "row", gap: 7, alignItems: "flex-start", padding: 11, borderRadius: 12, backgroundColor: "#EFF7FF", marginTop: 14 }, sourceText: { flex: 1, color: "#376B9B", fontSize: 11, lineHeight: 16, fontWeight: "700" }, coordinate: { color: "#829AB1", fontSize: 11, fontWeight: "700", marginTop: 12 }, primaryAction: { marginTop: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#1479E8", paddingVertical: 13, borderRadius: 13 }, primaryActionText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" } });
