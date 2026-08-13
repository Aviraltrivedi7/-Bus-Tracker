import { useCallback, useEffect, useRef } from "react";

import { useAuth } from "@/hooks/use-auth";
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
    setSavedDataSyncStatus,
    recordSavedDataSync,
  } = useTransitStore();
  const mergedUserId = useRef<number | null>(null);
  const completedSyncKey = useRef<string | null>(null);
  const mergeLocal = trpc.savedData.mergeLocal.useMutation();
  const saveRoute = trpc.savedRoutes.save.useMutation();
  const removeRoute = trpc.savedRoutes.remove.useMutation();
  const upsertFavourite = trpc.favouriteStops.upsert.useMutation();
  const removeFavourite = trpc.favouriteStops.remove.useMutation();

  const sync = useCallback(async () => {
    if (!isReady || !isAuthenticated || !user) return;

    try {
      setSavedDataSyncStatus("syncing");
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
        replaceSyncedSavedData({
          savedRoutes: result.savedRoutes.map((route) => route.routeId),
          favouriteStops: result.favouriteStops.map((stop) => ({
            stopId: stop.stopId,
            nickname: stop.nickname,
            alertRadiusMeters: stop.alertRadiusMeters,
            alertEnabled: stop.alertEnabled,
          })),
        });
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
      recordSavedDataSync(new Date().toISOString());
      setSavedDataSyncStatus("idle");
    } catch (error) {
      // Keep the local outbox intact for the next foreground/session retry.
      if (isUnauthorized(error)) mergedUserId.current = null;
      setSavedDataSyncStatus(isUnauthorized(error) ? "idle" : "error");
    }
  }, [alertRadiusMeters, clearSavedDataSyncOperation, favoriteStopNicknames, favoriteStopRadii, favoriteStops, isAuthenticated, isReady, mergeLocal, recordSavedDataSync, removeFavourite, removeRoute, replaceSyncedSavedData, saveRoute, savedDataSyncOutbox, savedRoutes, setSavedDataSyncStatus, upsertFavourite, user]);

  useEffect(() => {
    if (!isReady || !isAuthenticated || !user) return;
    const syncKey = `${user.id}:${savedDataSyncRequestRevision}:${savedDataSyncOutbox.map((operation) => operation.key).join("|")}`;
    if (completedSyncKey.current === syncKey) return;
    completedSyncKey.current = syncKey;
    void sync();
  }, [isAuthenticated, isReady, savedDataSyncOutbox, savedDataSyncRequestRevision, sync, user]);

  return null;
}
