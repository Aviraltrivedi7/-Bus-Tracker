import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import type { TransitRoute, Vehicle } from "@/lib/transit-data";

export function RouteBadge({ route, compact = false }: { route: TransitRoute; compact?: boolean }) {
  return (
    <View style={[styles.routeBadge, { backgroundColor: route.color }, compact && styles.routeBadgeCompact]}>
      <Text style={[styles.routeBadgeText, compact && styles.routeBadgeTextCompact]}>{route.number}</Text>
    </View>
  );
}

export function StatusPill({ vehicle }: { vehicle: Vehicle }) {
  const delayed = vehicle.status === "delayed";
  return (
    <View style={[styles.statusPill, delayed ? styles.statusDelayed : styles.statusOnTime]}>
      <View style={[styles.statusDot, delayed ? styles.dotDelayed : styles.dotOnTime]} />
      <Text style={[styles.statusText, delayed ? styles.delayedText : styles.onTimeText]}>
        {delayed ? `${vehicle.delayMinutes ?? 0} min late` : "On time"}
      </Text>
    </View>
  );
}

export function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} style={({ pressed }) => [styles.textAction, pressed && styles.pressed]}>
          <Text style={styles.textActionLabel}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function PrimaryButton({ label, icon, onPress, secondary = false, disabled = false, style }: { label: string; icon?: keyof typeof MaterialIcons.glyphMap; onPress: () => void; secondary?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.primaryButton, secondary && styles.secondaryButton, disabled && styles.disabledButton, pressed && styles.pressed, style]}
    >
      {icon ? <MaterialIcons name={icon} size={18} color={secondary ? "#1479E8" : "#FFFFFF"} /> : null}
      <Text style={[styles.primaryButtonLabel, secondary && styles.secondaryButtonLabel]}>{label}</Text>
    </Pressable>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <View style={styles.demoNote}>
      <MaterialIcons name="info-outline" size={18} color="#376B9B" />
      <Text style={styles.demoNoteText}>{children}</Text>
    </View>
  );
}

export function Amenity({ icon, label }: { icon: keyof typeof MaterialIcons.glyphMap; label: string }) {
  return (
    <View style={styles.amenity}>
      <MaterialIcons name={icon} size={15} color="#52708D" />
      <Text style={styles.amenityText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  routeBadge: { minWidth: 48, height: 38, paddingHorizontal: 9, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  routeBadgeCompact: { minWidth: 42, height: 32, borderRadius: 10 },
  routeBadgeText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", letterSpacing: 0.3 },
  routeBadgeTextCompact: { fontSize: 14 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 5 },
  statusOnTime: { backgroundColor: "#E6F7EE" },
  statusDelayed: { backgroundColor: "#FFF3E2" },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  dotOnTime: { backgroundColor: "#159B5A" },
  dotDelayed: { backgroundColor: "#E38216" },
  statusText: { fontSize: 12, fontWeight: "700" },
  onTimeText: { color: "#137C49" },
  delayedText: { color: "#AC5E08" },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: { fontSize: 19, lineHeight: 25, fontWeight: "800", color: "#102A43", letterSpacing: -0.2 },
  textAction: { paddingVertical: 6, paddingLeft: 12 },
  textActionLabel: { color: "#1479E8", fontSize: 14, fontWeight: "700" },
  primaryButton: { minHeight: 48, paddingHorizontal: 18, borderRadius: 14, backgroundColor: "#1479E8", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 },
  secondaryButton: { backgroundColor: "#EDF6FF", borderWidth: 1, borderColor: "#CDE5FF" },
  disabledButton: { opacity: 0.45 },
  primaryButtonLabel: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
  secondaryButtonLabel: { color: "#1479E8" },
  pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
  demoNote: { flexDirection: "row", gap: 8, alignItems: "flex-start", borderRadius: 14, backgroundColor: "#EFF7FF", borderWidth: 1, borderColor: "#CDE5FF", padding: 12 },
  demoNoteText: { flex: 1, color: "#376B9B", fontSize: 12, lineHeight: 17, fontWeight: "600" },
  amenity: { flexDirection: "row", gap: 5, alignItems: "center", borderRadius: 8, backgroundColor: "#F3F7FA", paddingHorizontal: 8, paddingVertical: 6 },
  amenityText: { color: "#52708D", fontSize: 12, fontWeight: "600" },
});
