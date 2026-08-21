import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { forwardRef, useImperativeHandle } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { LiveMapHandle, LiveMapProps } from "./live-map.native";

export const LiveMap = forwardRef<LiveMapHandle, LiveMapProps>(function LiveMap({ vehicles }: LiveMapProps, ref) {
  useImperativeHandle(ref, () => ({ animateToRegion: () => undefined, fitToCoordinates: () => undefined }), []);
  return <View style={styles.map}><MaterialIcons name="map" size={32} color="#1479E8" /><Text style={styles.title}>Live map works in Expo Go</Text><Text style={styles.copy}>{vehicles.length ? `${vehicles.length} live vehicles are currently available in the mobile tracker.` : "Open the mobile project in Expo Go to see the interactive vehicle map."}</Text></View>;
});
const styles = StyleSheet.create({ map: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 }, title: { color: "#243B53", fontWeight: "800", marginTop: 11 }, copy: { color: "#627D98", textAlign: "center", fontSize: 12, lineHeight: 18, marginTop: 4 } });
