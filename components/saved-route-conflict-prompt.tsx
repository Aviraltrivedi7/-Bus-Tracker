import { useEffect, useRef } from "react";
import { Alert } from "react-native";

import { getRoute } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";

/** Prompts only when two devices made opposite saved-route choices after a prior sync. */
export function SavedRouteConflictPrompt() {
  const { savedRouteConflict, resolveSavedRouteConflict } = useTransitStore();
  const shownRouteId = useRef<string | null>(null);

  useEffect(() => {
    if (!savedRouteConflict || shownRouteId.current === savedRouteConflict.routeId) return;
    shownRouteId.current = savedRouteConflict.routeId;
    const routeName = getRoute(savedRouteConflict.routeId)?.name ?? savedRouteConflict.routeId;
    const serverChoice = savedRouteConflict.serverHasRoute ? "saved" : "removed";
    Alert.alert(
      "Saved route conflict",
      `Another device has ${serverChoice} ${routeName}, while this device has a different pending choice. Choose which version to keep before syncing.`,
      [
        { text: "Use server version", style: "destructive", onPress: () => { shownRouteId.current = null; resolveSavedRouteConflict("server"); } },
        { text: "Keep my local choice", onPress: () => { shownRouteId.current = null; resolveSavedRouteConflict("local"); } },
      ],
      { cancelable: false },
    );
  }, [resolveSavedRouteConflict, savedRouteConflict]);

  return null;
}
