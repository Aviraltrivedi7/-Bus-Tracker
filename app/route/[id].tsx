import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { PrimaryButton, RouteBadge } from "@/components/transit-ui";
import { getDisplayStops, getNextPublishedDeparture, getRoute } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";

export default function RouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const route = getRoute(id);
  const { savedRoutes, toggleSavedRoute, recordRouteView } = useTransitStore();

  useEffect(() => {
    if (route) recordRouteView(route.id);
  }, [recordRouteView, route]);

  if (!route) return <MissingRoute />;

  const isSaved = savedRoutes.includes(route.id);
  const displayStops = getDisplayStops(route);
  const hasLiveTracking = Boolean(route.portalCode);
  const nextDeparture = getNextPublishedDeparture(route);
  const timelineTitle = displayStops.length > 2 ? `Published route stops (${displayStops.length})` : "Published route endpoints";

  return (
    <ScreenContainer className="flex-1" edges={["top", "bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.back()} style={styles.roundButton}><MaterialIcons name="arrow-back" size={22} color="#102A43" /></Pressable>
          <Pressable onPress={() => toggleSavedRoute(route.id)} style={styles.roundButton}><MaterialIcons name={isSaved ? "bookmark" : "bookmark-border"} size={22} color="#1479E8" /></Pressable>
        </View>
        <View style={styles.header}>
          <RouteBadge route={route} />
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>{hasLiveTracking ? "LIVE GPS TRACKING" : "PUBLISHED TIMETABLE"}</Text>
            <Text style={styles.title}>{route.name}</Text>
            <Text style={styles.hindi}>{route.nameHindi}</Text>
          </View>
        </View>
        <View style={styles.actions}>
          <PrimaryButton icon={isSaved ? "bookmark" : "bookmark-border"} label={isSaved ? "Saved" : "Save route"} secondary={isSaved} onPress={() => toggleSavedRoute(route.id)} style={styles.action} />
          {hasLiveTracking ? <PrimaryButton icon="near-me" label="Track live" onPress={() => router.push(`/live/${route.id}` as never)} style={styles.action} /> : null}
        </View>
        <View style={styles.notice}>
          <MaterialIcons name={hasLiveTracking ? "gps-fixed" : "schedule"} size={19} color="#1479E8" />
          <Text style={styles.noticeText}>{hasLiveTracking ? "Public GPS vehicle positions are available on the live map. The operator source does not publish named-stop ETAs, intermediate stop calls, or current fare for this route." : `Published timetable. ${nextDeparture ? `Next listed departure: ${nextDeparture}.` : "No departure time is stated."}`}</Text>
        </View>
        {hasLiveTracking ? <View style={styles.liveCard}><MaterialIcons name="map" size={21} color="#1479E8" /><View style={styles.liveCopy}><Text style={styles.liveTitle}>Open live vehicle map</Text><Text style={styles.liveText}>See current public GPS positions for active vehicles. Arrival prediction is hidden until an authorised operator feed provides it.</Text></View><Pressable onPress={() => router.push(`/live/${route.id}` as never)}><Text style={styles.liveAction}>Open</Text></Pressable></View> : null}
        <Text style={styles.sectionTitle}>{timelineTitle}</Text>
        <View style={styles.stopsCard}>{displayStops.map((stop, index) => <View key={stop.id} style={styles.stopRow}><View style={styles.track}><View style={[styles.dot, index === 0 ? styles.originDot : index === displayStops.length - 1 ? styles.destinationDot : undefined]} />{index < displayStops.length - 1 ? <View style={styles.line} /> : null}</View><View style={styles.stopCopy}><Text style={styles.stopName}>{stop.name}</Text>{stop.time ? <Text style={styles.time}>{stop.time}</Text> : <Text style={styles.sub}>{index === 0 ? "Published origin" : index === displayStops.length - 1 ? "Published destination" : "Published route stop"}</Text>}</View></View>)}</View>
        <Text style={styles.sectionTitle}>Departure & journey time</Text>
        <View style={styles.infoCard}><MaterialIcons name="schedule" size={22} color="#1479E8" /><View style={styles.infoCopy}><Text style={styles.infoTitle}>{route.departures.length ? route.departures.join(" · ") : "Live route; fixed departures not published"}</Text><Text style={styles.infoDetail}>{route.journeyLabel}</Text></View></View>
        <Text style={styles.sectionTitle}>Fare</Text>
        <View style={styles.fareCard}><MaterialIcons name="payments" size={21} color="#AD6A12" /><View style={styles.infoCopy}><Text style={styles.fareTitle}>{route.fare.label}</Text><Text style={styles.fareDetail}>{route.fare.detail}</Text></View></View>
        <Text style={styles.sectionTitle}>Source</Text>
        <View style={styles.source}><MaterialIcons name="verified" size={19} color="#1479E8" /><View style={styles.infoCopy}><Text style={styles.sourceTitle}>{route.source.label}</Text><Text style={styles.sourceDetail}>Reviewed {route.source.reviewedOn}</Text></View></View>
      </ScrollView>
    </ScreenContainer>
  );
}

function MissingRoute() { return <ScreenContainer className="items-center justify-center p-6"><MaterialIcons name="route" size={35} color="#829AB1" /><Text style={styles.missing}>Route not found</Text><PrimaryButton label="Browse routes" onPress={() => router.replace("/search" as never)} /></ScreenContainer>; }

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 38 }, topRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 }, roundButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D9E2EC", justifyContent: "center", alignItems: "center" }, header: { flexDirection: "row", gap: 13, alignItems: "center", marginTop: 21 }, headerCopy: { flex: 1 }, kicker: { color: "#52708D", fontSize: 10, letterSpacing: 0.9, fontWeight: "800" }, title: { color: "#102A43", fontSize: 22, lineHeight: 28, fontWeight: "800", marginTop: 4 }, hindi: { color: "#627D98", fontWeight: "600", fontSize: 13, marginTop: 4 }, actions: { flexDirection: "row", gap: 10, marginTop: 21 }, action: { flex: 1 }, notice: { flexDirection: "row", gap: 9, backgroundColor: "#EFF7FF", borderWidth: 1, borderColor: "#CDE5FF", borderRadius: 15, padding: 13, marginTop: 14 }, noticeText: { flex: 1, color: "#376B9B", fontSize: 12, lineHeight: 18, fontWeight: "600" }, liveCard: { flexDirection: "row", gap: 10, alignItems: "center", padding: 13, backgroundColor: "#FFFFFF", borderRadius: 15, borderWidth: 1, borderColor: "#CDE5FF", marginTop: 12 }, liveCopy: { flex: 1 }, liveTitle: { color: "#376B9B", fontSize: 13, fontWeight: "800" }, liveText: { color: "#52708D", fontSize: 11, lineHeight: 16, marginTop: 2 }, liveAction: { color: "#1479E8", fontSize: 11, fontWeight: "900" }, sectionTitle: { color: "#102A43", fontSize: 19, fontWeight: "800", marginTop: 27, marginBottom: 12 }, stopsCard: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5", borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16 }, stopRow: { flexDirection: "row", minHeight: 48 }, track: { width: 26, alignItems: "center" }, dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: "#AFCFEF", marginTop: 4, zIndex: 1 }, originDot: { backgroundColor: "#1479E8" }, destinationDot: { backgroundColor: "#0E9F93" }, line: { width: 2, flex: 1, minHeight: 28, backgroundColor: "#D9E9F8", marginTop: -1 }, stopCopy: { flex: 1, paddingLeft: 4, paddingBottom: 14 }, stopName: { color: "#243B53", fontWeight: "700", fontSize: 13, lineHeight: 18 }, time: { color: "#1479E8", fontSize: 12, fontWeight: "800", marginTop: 3 }, sub: { color: "#829AB1", fontSize: 11, fontWeight: "600", marginTop: 3 }, infoCard: { flexDirection: "row", gap: 12, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E8EFF5", borderRadius: 18, padding: 14 }, infoCopy: { flex: 1 }, infoTitle: { color: "#243B53", fontSize: 14, lineHeight: 20, fontWeight: "800" }, infoDetail: { color: "#627D98", fontSize: 12, lineHeight: 18, marginTop: 4 }, fareCard: { flexDirection: "row", gap: 12, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#F8D7A9", borderRadius: 18, padding: 14 }, fareTitle: { color: "#7D540E", fontSize: 14, fontWeight: "800" }, fareDetail: { color: "#986B21", fontSize: 12, lineHeight: 18, marginTop: 4 }, source: { flexDirection: "row", alignItems: "center", gap: 11, padding: 14, borderRadius: 17, borderWidth: 1, borderColor: "#CDE5FF", backgroundColor: "#EFF7FF" }, sourceTitle: { color: "#376B9B", fontSize: 14, fontWeight: "800" }, sourceDetail: { color: "#52708D", fontSize: 12, marginTop: 3 }, missing: { color: "#243B53", fontSize: 20, fontWeight: "800", marginTop: 14 },
});
