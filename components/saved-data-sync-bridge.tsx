import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";

import { useAuth } from "@/hooks/use-auth";
import { useInternetReachability } from "@/hooks/use-internet-reachability";
import { useTransitStore } from "@/lib/transit-store";
import { trpc } from "@/lib/trpc";

function isUnauthorized(error: unknown) {
  return typeof error === "object" && error !== null && "data" in error && (error as { data?: { code?: string } }).data?.code === "UNAUTHORIZED";
}

/**
 * Keeps the existing device-local experience responsive, then reconciles only
 * authenticated user-owned saved data with the server. It intentionally does
 * not touch demo progress, live GPS snapshots, or notification permissions.
 */
export function SavedDataSyncBridge() {
  const { user, isAuthenticated } = useAuth();
  const isInternetReachable = useInternetReachability();
  const {
    isReady,
    savedRoutes,
    favoriteStops,
    favoriteStopNicknames,
    favoriteStopRadii,
    alertRadiusMeters,
    savedDataSyncOutbox,
    replaceSyncedSavedData,
    clearSavedDataSyncOperation,
    savedDataSyncRequestRevision,
    savedDataAutoSyncRevision,
    savedDataCacheRevision,
    lastSavedDataSyncedAt,
    lastSyncedSavedRoutes,
    setSavedDataSyncStatus,
    setSavedDataSyncFeedback,
    setSavedDataAutoRetry,
    presentSavedRouteConflict,
    recordSyncedSavedRoutes,
    appendSyncHistory,
    clearRouteConflictBatchChoice,
    recordSavedDataSync,
    requestBackgroundSavedDataSync,
  } = useTransitStore();
  const mergedUserId = useRef<number | null>(null);
  const completedSyncKey = useRef<string | null>(null);
  const completedManualRequest = useRef(0);
  const appState = useRef(AppState.currentState);
  const autoRetryCount = useRef(0);
  const autoRetryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mergeLocal = trpc.savedData.mergeLocal.useMutation();
  const saveRoute = trpc.savedRoutes.save.useMutation();
  const removeRoute = trpc.savedRoutes.remove.useMutation();
  const upsertFavourite = trpc.favouriteStops.upsert.useMutation();
  const removeFavourite = trpc.favouriteStops.remove.useMutation();
  const savedRoutesQuery = trpc.savedRoutes.list.useQuery(undefined, { enabled: false, retry: false });

  const clearAutoRetry = useCallback(() => {
    if (autoRetryTimer.current) clearTimeout(autoRetryTimer.current);
    autoRetryTimer.current = null;
    setSavedDataAutoRetry(null);
  }, [setSavedDataAutoRetry]);

  const scheduleAutoRetry = useCallback(() => {
    if (!isInternetReachable || autoRetryCount.current >= 3 || autoRetryTimer.current) return;
    const retryDelay = [5_000, 15_000, 45_000][autoRetryCount.current];
    autoRetryCount.current += 1;
    setSavedDataAutoRetry({ attempt: autoRetryCount.current, total: 3 });
    appendSyncHistory({ kind: "retry", title: `Background retry ${autoRetryCount.current} of 3 queued`, detail: `Saved data will retry automatically in ${Math.round(retryDelay / 1000)} seconds.` });
    autoRetryTimer.current = setTimeout(() => {
      autoRetryTimer.current = null;
      requestBackgroundSavedDataSync();
    }, retryDelay);
  }, [appendSyncHistory, isInternetReachable, requestBackgroundSavedDataSync, setSavedDataAutoRetry]);

  const sync = useCallback(async (manual: boolean) => {
    if (!isReady || !isAuthenticated || !user || !isInternetReachable) return;

    try {
      setSavedDataSyncStatus("syncing");
      const serverRouteResult = await savedRoutesQuery.refetch();
      const serverRouteIds = new Set((serverRouteResult.data ?? []).map((route) => route.routeId));
      const pendingRouteOperation = savedDataSyncOutbox.find((operation) => {
        if (operation.resource !== "savedRoute") return false;
        const localHasRoute = operation.action === "save";
        const baselineHadRoute = lastSyncedSavedRoutes.includes(operation.routeId);
        const serverHasRoute = serverRouteIds.has(operation.routeId);
        return Boolean(lastSavedDataSyncedAt) && serverHasRoute !== baselineHadRoute && localHasRoute !== serverHasRoute;
      });
      if (pendingRouteOperation?.resource === "savedRoute") {
        presentSavedRouteConflict({ routeId: pendingRouteOperation.routeId, serverHasRoute: serverRouteIds.has(pendingRouteOperation.routeId) });
        setSavedDataSyncStatus("idle");
        return;
      }
      if (mergedUserId.current !== user.id) {
        const result = await mergeLocal.mutateAsync({
          routeIds: savedRoutes,
          favouriteStops: favoriteStops.map((stopId) => ({
            stopId,
            nickname: favoriteStopNicknames[stopId] ?? null,
            alertRadiusMeters: favoriteStopRadii[stopId] ?? alertRadiusMeters,
            alertEnabled: true,
          })),
        });
        const syncedRouteIds = result.savedRoutes.map((route) => route.routeId);
        replaceSyncedSavedData({
          savedRoutes: syncedRouteIds,
          favouriteStops: result.favouriteStops.map((stop) => ({
            stopId: stop.stopId,
            nickname: stop.nickname,
            alertRadiusMeters: stop.alertRadiusMeters,
            alertEnabled: stop.alertEnabled,
          })),
        });
        recordSyncedSavedRoutes(syncedRouteIds);
        mergedUserId.current = user.id;
      }

      for (const operation of savedDataSyncOutbox) {
        if (operation.resource === "savedRoute") {
          if (operation.action === "save") await saveRoute.mutateAsync({ routeId: operation.routeId });
          else await removeRoute.mutateAsync({ routeId: operation.routeId });
        } else if (operation.action === "upsert") {
          await upsertFavourite.mutateAsync({
            stopId: operation.stopId,
            nickname: operation.nickname ?? null,
            alertRadiusMeters: operation.alertRadiusMeters ?? alertRadiusMeters,
            alertEnabled: operation.alertEnabled ?? true,
          });
        } else {
          await removeFavourite.mutateAsync({ stopId: operation.stopId });
        }
        clearSavedDataSyncOperation(operation.key);
      }
      const locallyRemovedRouteIds = new Set(savedDataSyncOutbox.filter((operation): operation is Extract<typeof operation, { resource: "savedRoute" }> => operation.resource === "savedRoute" && operation.action === "remove").map((operation) => operation.routeId));
      recordSyncedSavedRoutes([...new Set([...Array.from(serverRouteIds).filter((routeId) => !locallyRemovedRouteIds.has(routeId)), ...savedRoutes])]);
      recordSavedDataSync(new Date().toISOString());
      setSavedDataSyncStatus("idle");
      autoRetryCount.current = 0;
      clearAutoRetry();
      clearRouteConflictBatchChoice();
      appendSyncHistory({ kind: "success", title: manual ? "Manual sync completed" : "Background sync completed", detail: "Saved routes and favourite stops were reconciled successfully." });
      if (manual) setSavedDataSyncFeedback({ kind: "success", message: "Saved routes and favourite stops are up to date." });
    } catch (error) {
      // Keep the local outbox intact for the next foreground/session retry.
      if (isUnauthorized(error)) mergedUserId.current = null;
      setSavedDataSyncStatus(isUnauthorized(error) ? "idle" : "error");
      appendSyncHistory({ kind: "failure", title: manual ? "Manual sync could not finish" : "Background sync could not finish", detail: isUnauthorized(error) ? "Sign in again before synchronizing saved data." : "Changes remain safely cached on this device." });
      if (manual) setSavedDataSyncFeedback({ kind: "error", message: isUnauthorized(error) ? "Please sign in again before syncing." : "Sync could not finish. Your changes remain safely on this device." });
      if (!manual && !isUnauthorized(error)) scheduleAutoRetry();
    }
  }, [alertRadiusMeters, appendSyncHistory, clearAutoRetry, clearRouteConflictBatchChoice, clearSavedDataSyncOperation, favoriteStopNicknames, favoriteStopRadii, favoriteStops, isAuthenticated, isInternetReachable, isReady, lastSavedDataSyncedAt, lastSyncedSavedRoutes, mergeLocal, presentSavedRouteConflict, recordSavedDataSync, recordSyncedSavedRoutes, removeFavourite, removeRoute, replaceSyncedSavedData, saveRoute, savedDataSyncOutbox, savedRoutes, savedRoutesQuery, scheduleAutoRetry, setSavedDataSyncFeedback, setSavedDataSyncStatus, upsertFavourite, user]);

  useEffect(() => {
    mergedUserId.current = null;
    completedSyncKey.current = null;
    autoRetryCount.current = 0;
    clearAutoRetry();
  }, [clearAutoRetry, savedDataCacheRevision]);

  useEffect(() => {
    if (!isReady || !isAuthenticated || !user || !isInternetReachable) return;
    const manual = savedDataSyncRequestRevision > completedManualRequest.current;
    const syncKey = `${user.id}:${savedDataSyncRequestRevision}:${savedDataAutoSyncRevision}:${savedDataSyncOutbox.map((operation) => operation.key).join("|")}`;
    if (completedSyncKey.current === syncKey) return;
    completedSyncKey.current = syncKey;
    if (manual) completedManualRequest.current = savedDataSyncRequestRevision;
    void sync(manual);
  }, [isAuthenticated, isInternetReachable, isReady, savedDataAutoSyncRevision, savedDataSyncOutbox, savedDataSyncRequestRevision, sync, user]);

  useEffect(() => {
    if (isInternetReachable) requestBackgroundSavedDataSync();
  }, [isInternetReachable, requestBackgroundSavedDataSync]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (appState.current !== "active" && nextState === "active") requestBackgroundSavedDataSync();
      appState.current = nextState;
    });
    return () => subscription.remove();
  }, [requestBackgroundSavedDataSync]);

  useEffect(() => () => clearAutoRetry(), [clearAutoRetry]);

  return null;
}
