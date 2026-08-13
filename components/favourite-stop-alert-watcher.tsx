import { useEffect } from "react";
import { AppState, Platform } from "react-native";

import { getAndroidDevicePushToken, notifyBusNearFavouriteStop } from "@/lib/bus-notifications";
import { canSendProximityAlert, findProximityCandidates, getFavouriteEndpointTargets } from "@/lib/proximity-alerts";
import { PORTAL_ROUTE_CODES } from "@/lib/transit-data";
import { useTransitStore } from "@/lib/transit-store";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/use-auth";

export function FavouriteStopAlertWatcher() {
  const { isAuthenticated } = useAuth();
  const { favoriteStops, favoriteStopRadii, nativeAlertsEnabled, proximityAlertLog, alertRadiusMeters, recordProximityAlert, remoteRegistrationRevision, setRemoteRegistrationStatus } = useTransitStore();
  const routeCodes = [...new Set(getFavouriteEndpointTargets(favoriteStops).map((target) => target.routeCode))] as (typeof PORTAL_ROUTE_CODES)[number][];
  const live = trpc.transit.liveBatch.useQuery({ routeCodes: routeCodes.length ? routeCodes : ["KE1"] }, { enabled: Platform.OS !== "web" && nativeAlertsEnabled && routeCodes.length > 0, refetchInterval: 30_000, refetchOnWindowFocus: true });
  const registerRemote = trpc.remoteAlerts.register.useMutation();
  useEffect(() => { let active = true; if (!isAuthenticated || !nativeAlertsEnabled || !favoriteStops.length) { setRemoteRegistrationStatus("idle"); return () => { active = false; }; } setRemoteRegistrationStatus("registering"); getAndroidDevicePushToken().then(async (deviceToken) => { if (!deviceToken) { if (active) setRemoteRegistrationStatus("unavailable"); return; } try { await registerRemote.mutateAsync({ deviceToken, favoriteStopIds: favoriteStops, alertRadiusMeters }); if (active) setRemoteRegistrationStatus("registered"); } catch { if (active) setRemoteRegistrationStatus("error"); } }); return () => { active = false; }; }, [alertRadiusMeters, favoriteStops, isAuthenticated, nativeAlertsEnabled, registerRemote, remoteRegistrationRevision, setRemoteRegistrationStatus]);
  useEffect(() => {
    if (!nativeAlertsEnabled || !live.data?.length || AppState.currentState !== "active") return;
    const candidates = findProximityCandidates(favoriteStops, live.data, alertRadiusMeters, favoriteStopRadii);
    candidates.filter((candidate) => canSendProximityAlert(proximityAlertLog, candidate.key)).forEach((candidate) => {
      notifyBusNearFavouriteStop(candidate).then((sent) => { if (sent) recordProximityAlert(candidate.key); });
    });
  }, [alertRadiusMeters, favoriteStopRadii, favoriteStops, live.data, nativeAlertsEnabled, proximityAlertLog, recordProximityAlert]);
  return null;
}
