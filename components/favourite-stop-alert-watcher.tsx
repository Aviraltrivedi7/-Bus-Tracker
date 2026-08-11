import { useEffect } from "react";
import { AppState, Platform } from "react-native";

import { getAndroidDevicePushToken, notifyBusNearFavouriteStop } from "@/lib/bus-notifications";
import { canSendProximityAlert, findProximityCandidates, getFavouriteEndpointTargets } from "@/lib/proximity-alerts";
import { PORTAL_ROUTE_CODES } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import { trpc } from "@/lib/trpc";

export function FavouriteStopAlertWatcher() {
  const { favoriteStops, nativeAlertsEnabled, proximityAlertLog, alertRadiusMeters, recordProximityAlert } = useTransitStore();
  const routeCodes = [...new Set(getFavouriteEndpointTargets(favoriteStops).map((target) => target.routeCode))] as (typeof PORTAL_ROUTE_CODES)[number][];
  const live = trpc.transit.liveBatch.useQuery({ routeCodes: routeCodes.length ? routeCodes : ["KE1"] }, { enabled: Platform.OS !== "web" && nativeAlertsEnabled && routeCodes.length > 0, refetchInterval: 30_000, refetchOnWindowFocus: true });
  const registerRemote = trpc.remoteAlerts.register.useMutation();
  useEffect(() => { if (!nativeAlertsEnabled || !favoriteStops.length) return; getAndroidDevicePushToken().then((deviceToken) => { if (deviceToken) registerRemote.mutate({ deviceToken, favoriteStopIds: favoriteStops, alertRadiusMeters }); }); }, [alertRadiusMeters, favoriteStops, nativeAlertsEnabled, registerRemote]);
  useEffect(() => {
    if (!nativeAlertsEnabled || !live.data?.length || AppState.currentState !== "active") return;
    const candidates = findProximityCandidates(favoriteStops, live.data, alertRadiusMeters);
    candidates.filter((candidate) => canSendProximityAlert(proximityAlertLog, candidate.key)).forEach((candidate) => {
      notifyBusNearFavouriteStop(candidate).then((sent) => { if (sent) recordProximityAlert(candidate.key); });
    });
  }, [alertRadiusMeters, favoriteStops, live.data, nativeAlertsEnabled, proximityAlertLog, recordProximityAlert]);
  return null;
}
