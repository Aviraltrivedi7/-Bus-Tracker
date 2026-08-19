import { useEffect, useMemo } from "react";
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
  const favouriteStopIdsKey = favoriteStops.join("|");
  const stableFavouriteStops = useMemo(() => favouriteStopIdsKey ? favouriteStopIdsKey.split("|") : [], [favouriteStopIdsKey]);
  const routeCodes = useMemo(() => [...new Set(getFavouriteEndpointTargets(stableFavouriteStops).map((target) => target.routeCode))] as (typeof PORTAL_ROUTE_CODES)[number][], [stableFavouriteStops]);
  const live = trpc.transit.liveBatch.useQuery({ routeCodes: routeCodes.length ? routeCodes : ["KE1"] }, { enabled: Platform.OS !== "web" && nativeAlertsEnabled && routeCodes.length > 0, refetchInterval: 30_000, refetchOnWindowFocus: true });
  const { mutateAsync: registerRemote } = trpc.remoteAlerts.register.useMutation();
  useEffect(() => { let active = true; if (!isAuthenticated || !nativeAlertsEnabled || !stableFavouriteStops.length) { setRemoteRegistrationStatus("idle"); return () => { active = false; }; } setRemoteRegistrationStatus("registering"); getAndroidDevicePushToken().then(async (deviceToken) => { if (!deviceToken) { if (active) setRemoteRegistrationStatus("unavailable"); return; } try { await registerRemote({ deviceToken, favoriteStopIds: stableFavouriteStops, alertRadiusMeters }); if (active) setRemoteRegistrationStatus("registered"); } catch { if (active) setRemoteRegistrationStatus("error"); } }); return () => { active = false; }; }, [alertRadiusMeters, favouriteStopIdsKey, isAuthenticated, nativeAlertsEnabled, registerRemote, remoteRegistrationRevision, setRemoteRegistrationStatus, stableFavouriteStops]);
  useEffect(() => {
    if (!nativeAlertsEnabled || !live.data?.length || AppState.currentState !== "active") return;
    const candidates = findProximityCandidates(stableFavouriteStops, live.data, alertRadiusMeters, favoriteStopRadii);
    candidates.filter((candidate) => canSendProximityAlert(proximityAlertLog, candidate.key)).forEach((candidate) => {
      notifyBusNearFavouriteStop(candidate).then((sent) => { if (sent) recordProximityAlert(candidate.key); });
    });
  }, [alertRadiusMeters, favoriteStopRadii, live.data, nativeAlertsEnabled, proximityAlertLog, recordProximityAlert, stableFavouriteStops]);
  return null;
}
