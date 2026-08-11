import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import { DemoNote } from "@/components/transit-ui";
import { useTransitStore } from "@/lib/transit-store";
import { ScreenContainer } from "@/components/screen-container";

export default function SettingsScreen() {
  const { inAppAlertsEnabled, setInAppAlertsEnabled, savedRoutes, alertedRoutes } = useTransitStore();
  const [showHindi, setShowHindi] = useState(true);
  return (
    <ScreenContainer className="flex-1">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.kicker}>PREFERENCES</Text><Text style={styles.title}>Settings</Text><Text style={styles.subtitle}>Choose how Bus Tracker Pro supports your commute.</Text>
        <View style={styles.group}><Text style={styles.groupTitle}>Experience</Text><SettingRow icon="notifications-none" title="In-app arrival reminders" detail="Show saved route reminders in Alerts" control={<Switch value={inAppAlertsEnabled} onValueChange={setInAppAlertsEnabled} trackColor={{ false: "#C5D4E2", true: "#8FC6FF" }} thumbColor={inAppAlertsEnabled ? "#1479E8" : "#FFFFFF"} />} /><Divider /><SettingRow icon="translate" title="Hindi stop names" detail="Display translated stop labels when available" control={<Switch value={showHindi} onValueChange={setShowHindi} trackColor={{ false: "#C5D4E2", true: "#8FC6FF" }} thumbColor={showHindi ? "#1479E8" : "#FFFFFF"} />} /></View>
        <View style={styles.group}><Text style={styles.groupTitle}>Your data</Text><SettingRow icon="bookmark-border" title="Saved routes" detail={`${savedRoutes.length} route${savedRoutes.length === 1 ? "" : "s"} saved`} /><Divider /><SettingRow icon="alarm" title="Arrival reminders" detail={`${alertedRoutes.length} reminder${alertedRoutes.length === 1 ? "" : "s"} enabled`} /></View>
        <DemoNote>Bus Tracker Pro uses local demonstration data on this device. It does not share your route preferences or track your location.</DemoNote>
        <View style={styles.version}><MaterialIcons name="directions-bus" size={22} color="#1479E8" /><View><Text style={styles.versionTitle}>Bus Tracker Pro</Text><Text style={styles.versionCopy}>Kanpur demonstration build · Version 1.0</Text></View></View>
      </ScrollView>
    </ScreenContainer>
  );
}

function SettingRow({ icon, title, detail, control }: { icon: keyof typeof MaterialIcons.glyphMap; title: string; detail: string; control?: React.ReactNode }) { return <View style={styles.row}><View style={styles.rowIcon}><MaterialIcons name={icon} size={20} color="#1479E8" /></View><View style={styles.rowText}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowDetail}>{detail}</Text></View>{control ?? <MaterialIcons name="chevron-right" size={21} color="#9FB3C8" />}</View>; }
function Divider() { return <View style={styles.divider} />; }

const styles = StyleSheet.create({ content: { padding: 20, paddingBottom: 36 }, kicker: { color: "#52708D", letterSpacing: 1.2, fontWeight: "800", fontSize: 11, marginTop: 8 }, title: { color: "#102A43", fontSize: 28, fontWeight: "800", letterSpacing: -0.6, marginTop: 7 }, subtitle: { color: "#627D98", fontSize: 15, lineHeight: 21, marginTop: 6, marginBottom: 25 }, group: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#E8EFF5", marginBottom: 17, overflow: "hidden" }, groupTitle: { color: "#52708D", fontWeight: "800", letterSpacing: 0.8, fontSize: 11, paddingHorizontal: 15, paddingTop: 14, paddingBottom: 7 }, row: { paddingHorizontal: 15, paddingVertical: 13, flexDirection: "row", alignItems: "center", gap: 11 }, rowIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#EDF6FF", justifyContent: "center", alignItems: "center" }, rowText: { flex: 1 }, rowTitle: { color: "#243B53", fontSize: 14, fontWeight: "800" }, rowDetail: { color: "#829AB1", fontSize: 12, lineHeight: 17, marginTop: 2 }, divider: { height: 1, backgroundColor: "#EDF2F7", marginLeft: 64 }, version: { flexDirection: "row", gap: 11, alignItems: "center", padding: 15, marginTop: 18 }, versionTitle: { color: "#243B53", fontSize: 14, fontWeight: "800" }, versionCopy: { color: "#829AB1", fontSize: 12, marginTop: 3 } });
