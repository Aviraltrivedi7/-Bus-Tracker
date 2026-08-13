import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text } from "react-native";

import { useTransitStore } from "@/lib/transit-store";

export function SavedDataSyncToast() {
  const { savedDataSyncFeedback, setSavedDataSyncFeedback } = useTransitStore();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!savedDataSyncFeedback) return;
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setSavedDataSyncFeedback(null));
    }, 3400);
    return () => clearTimeout(timer);
  }, [opacity, savedDataSyncFeedback, setSavedDataSyncFeedback]);

  if (!savedDataSyncFeedback) return null;
  return <Animated.View pointerEvents="none" style={[styles.toast, savedDataSyncFeedback.kind === "success" ? styles.success : styles.error, { opacity }]}><Text style={styles.text}>{savedDataSyncFeedback.message}</Text></Animated.View>;
}

const styles = StyleSheet.create({ toast: { position: "absolute", left: 18, right: 18, top: 56, zIndex: 30, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, shadowColor: "#102A43", shadowOpacity: 0.18, shadowRadius: 12, elevation: 6 }, success: { backgroundColor: "#0E7C6B" }, error: { backgroundColor: "#B42318" }, text: { color: "#FFFFFF", fontSize: 12, lineHeight: 17, fontWeight: "800", textAlign: "center" } });
