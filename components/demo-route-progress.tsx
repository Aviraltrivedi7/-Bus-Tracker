import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { StyleSheet, Text, View } from "react-native";

export function DemoRouteProgress({ progress }: { progress: number }) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Demo route progress</Text>
        <Text style={styles.percent}>{progress}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress}%` }]} />
        <View style={[styles.bus, { left: `${progress}%` }]}>
          <MaterialIcons name="directions-bus" size={14} color="#FFFFFF" />
        </View>
      </View>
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
});
