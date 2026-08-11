import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

export function DemoRouteProgress({ progress, upcomingStop, upcomingEta }: { progress: number; upcomingStop: string; upcomingEta: string }) {
  const animatedProgress = useRef(new Animated.Value(progress)).current;
  useEffect(() => { Animated.timing(animatedProgress, { toValue: progress, duration: 360, useNativeDriver: false }).start(); }, [animatedProgress, progress]);
  const animatedPercent = animatedProgress.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] });
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Demo route progress</Text>
        <Text style={styles.percent}>{progress}%</Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: animatedPercent }]} />
        <Animated.View style={[styles.bus, { left: animatedPercent }]}>
          <MaterialIcons name="directions-bus" size={14} color="#FFFFFF" />
        </Animated.View>
      </View>
      <View style={styles.upcoming}><MaterialIcons name="flag" size={15} color="#1479E8" /><View style={styles.upcomingCopy}><Text style={styles.upcomingLabel}>UPCOMING DEMO POINT</Text><Text style={styles.upcomingName}>{upcomingStop}</Text></View><Text style={styles.upcomingEta}>{upcomingEta}</Text></View>
      <View style={styles.labels}>
        <Text style={styles.label}>Origin</Text>
        <Text style={styles.label}>Illustrative position</Text>
        <Text style={styles.label}>Destination</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, padding: 11, borderRadius: 12, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D8E9FA" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: "#376B9B", fontSize: 12, fontWeight: "800" },
  percent: { color: "#1479E8", fontSize: 12, fontWeight: "900" },
  track: { height: 9, borderRadius: 9, backgroundColor: "#D8E9FA", marginTop: 12, position: "relative", justifyContent: "center" },
  fill: { height: 9, borderRadius: 9, backgroundColor: "#1479E8" },
  bus: { position: "absolute", marginLeft: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: "#1479E8", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#FFFFFF" },
  labels: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  label: { color: "#829AB1", fontSize: 9, fontWeight: "700", maxWidth: "36%" },
  upcoming: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 13, padding: 9, backgroundColor: "#F3F8FD", borderRadius: 9 },
  upcomingCopy: { flex: 1 },
  upcomingLabel: { color: "#52708D", fontSize: 9, fontWeight: "900", letterSpacing: 0.6 },
  upcomingName: { color: "#243B53", fontSize: 12, fontWeight: "800", marginTop: 2 },
  upcomingEta: { color: "#A66700", fontSize: 11, fontWeight: "900" },
});
