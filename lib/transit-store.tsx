import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { defaultTransitPreferences, mergeTransitPreferences, rememberRecentSearch, rememberRoute, toggleId, type RecentSearch, type SavedDataSyncOperation, type SyncHistoryEntry, type TransitPreferences } from "@/lib/transit-preferences";

type TransitStore = TransitPreferences & {
  isReady: boolean;
  lastRefreshed: string;
  toggleSavedRoute: (routeId: string) => void;
  toggleRouteAlert: (routeId: string) => void;
  toggleFavoriteStop: (stopId: string) => void;
  setNativeAlertsEnabled: (enabled: boolean) => void;
  recordProximityAlert: (key: string) => void;
  setAlertRadiusMeters: (radius: 500 | 1000) => void;
  setNearbyMarkerRadiusMeters: (radius: 500 | 1000 | 2000 | 3000 | 4000 | 5000) => void;
  setFavoriteStopRadius: (stopId: string, radius: 500 | 1000) => void;
  setFavoriteStopNickname: (stopId: string, nickname: string) => void;
  remoteRegistrationStatus: "idle" | "registering" | "registered" | "unavailable" | "error";
  remoteRegistrationRevision: number;
  setRemoteRegistrationStatus: (status: "idle" | "registering" | "registered" | "unavailable" | "error") => void;
  refreshRemoteRegistration: () => void;
  recordRouteView: (routeId: string) => void;
  togglePinnedRoute: (routeId: string) => void;
  reorderPinnedRoutes: (orderedRouteIds: string[]) => void;
  recordRecentSearch: (entry: RecentSearch) => void;
  clearRecentSearches: () => void;
  markAlertsRead: () => void;
  setInAppAlertsEnabled: (enabled: boolean) => void;
  refreshSnapshot: () => void;
  savedDataSyncOutbox: SavedDataSyncOperation[];
  replaceSyncedSavedData: (input: { savedRoutes: string[]; favouriteStops: Array<{ stopId: string; nickname: string | null; alertRadiusMeters: number; alertEnabled: boolean }> }) => void;
  clearSavedDataSyncOperation: (key: string) => void;
  lastSavedDataSyncedAt: string | null;
  savedDataSyncStatus: "idle" | "syncing" | "error";
  requestSavedDataSync: () => void;
  setSavedDataSyncStatus: (status: "idle" | "syncing" | "error") => void;
  recordSavedDataSync: (timestamp: string) => void;
  savedDataSyncRequestRevision: number;
  savedDataAutoSyncRevision: number;
  savedDataSyncFeedback: { kind: "success" | "error"; message: string } | null;
  savedDataAutoRetry: { attempt: number; total: number } | null;
  requestBackgroundSavedDataSync: () => void;
  setSavedDataSyncFeedback: (feedback: { kind: "success" | "error"; message: string } | null) => void;
  setSavedDataAutoRetry: (retry: { attempt: number; total: number } | null) => void;
  savedDataCacheRevision: number;
  clearLocalCache: () => Promise<void>;
  savedRouteConflict: { routeId: string; serverHasRoute: boolean } | null;
  routeConflictBatchChoice: "local" | "server" | null;
  presentSavedRouteConflict: (conflict: { routeId: string; serverHasRoute: boolean }) => void;
  resolveSavedRouteConflict: (choice: "local" | "server", applyToAll?: boolean) => void;
  clearRouteConflictBatchChoice: () => void;
  recordSyncedSavedRoutes: (routeIds: string[]) => void;
  appendSyncHistory: (entry: Omit<SyncHistoryEntry, "id" | "at">) => void;
};

const STORAGE_KEY = "bus-tracker-pro-preferences-v1";

const TransitStoreContext = createContext<TransitStore | null>(null);

export function TransitStoreProvider({ children }: PropsWithChildren) {
  const [preferences, setPreferences] = useState<TransitPreferences>(defaultTransitPreferences);
  const [isReady, setIsReady] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(() => new Date().toISOString());
  const [remoteRegistrationStatus, setRemoteRegistrationStatus] = useState<"idle" | "registering" | "registered" | "unavailable" | "error">("idle");
  const [remoteRegistrationRevision, setRemoteRegistrationRevision] = useState(0);
  const [savedDataSyncStatus, setSavedDataSyncStatus] = useState<"idle" | "syncing" | "error">("idle");
  const [savedDataSyncRequestRevision, setSavedDataSyncRequestRevision] = useState(0);
  const [savedDataAutoSyncRevision, setSavedDataAutoSyncRevision] = useState(0);
  const [savedDataSyncFeedback, setSavedDataSyncFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [savedDataAutoRetry, setSavedDataAutoRetry] = useState<{ attempt: number; total: number } | null>(null);
  const [savedDataCacheRevision, setSavedDataCacheRevision] = useState(0);
  const [savedRouteConflict, setSavedRouteConflict] = useState<{ routeId: string; serverHasRoute: boolean } | null>(null);
  const [routeConflictBatchChoice, setRouteConflictBatchChoice] = useState<"local" | "server" | null>(null);
  const updateRemoteRegistrationStatus = useCallback((status: "idle" | "registering" | "registered" | "unavailable" | "error") => {
    setRemoteRegistrationStatus((current) => current === status ? current : status);
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw || !active) return;
        const saved = JSON.parse(raw) as Partial<TransitPreferences>;
        setPreferences(mergeTransitPreferences(saved));
      })
      .catch(() => undefined)
      .finally(() => active && setIsReady(true));
    return () => {
      active = false;
    };
  }, []);

  const updatePreferences = useCallback((updater: (previous: TransitPreferences) => TransitPreferences) => {
    setPreferences((previous) => {
      const next = updater(previous);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const queueSavedDataOperation = useCallback((current: TransitPreferences, operation: SavedDataSyncOperation) => ({
    ...current,
    savedDataSyncOutbox: [...current.savedDataSyncOutbox.filter((item) => item.key !== operation.key), operation],
  }), []);

  const clearLocalCache = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } finally {
      setPreferences(defaultTransitPreferences);
      setLastRefreshed(new Date().toISOString());
      setRemoteRegistrationStatus("idle");
      setSavedDataSyncStatus("idle");
      setSavedDataAutoRetry(null);
      setRouteConflictBatchChoice(null);
      setSavedDataSyncFeedback({ kind: "success", message: "Local cache cleared. Synced account data can be restored on the next connection." });
      setSavedDataCacheRevision((revision) => revision + 1);
      setSavedDataAutoSyncRevision((revision) => revision + 1);
    }
  }, []);

  const value = useMemo<TransitStore>(() => ({
    ...preferences,
    isReady,
    lastRefreshed,
    remoteRegistrationStatus,
    remoteRegistrationRevision,
    savedDataSyncStatus,
    savedDataSyncRequestRevision,
    savedDataAutoSyncRevision,
    savedDataSyncFeedback,
    savedDataAutoRetry,
    savedDataCacheRevision,
    savedRouteConflict,
    routeConflictBatchChoice,
    toggleSavedRoute: (routeId) => updatePreferences((current) => {
      const isRemoving = current.savedRoutes.includes(routeId);
      const next = { ...current, savedRoutes: toggleId(current.savedRoutes, routeId), savedRoutesCacheUpdatedAt: new Date().toISOString() };
      return queueSavedDataOperation(next, { key: `savedRoute:${routeId}`, resource: "savedRoute", action: isRemoving ? "remove" : "save", routeId });
    }),
    toggleRouteAlert: (routeId) => updatePreferences((current) => ({ ...current, alertedRoutes: toggleId(current.alertedRoutes, routeId) })),
    toggleFavoriteStop: (stopId) => updatePreferences((current) => { const isRemoving = current.favoriteStops.includes(stopId); const favoriteStopRadii = { ...current.favoriteStopRadii }; const favoriteStopNicknames = { ...current.favoriteStopNicknames }; if (isRemoving) { delete favoriteStopRadii[stopId]; delete favoriteStopNicknames[stopId]; } const next = { ...current, favoriteStops: toggleId(current.favoriteStops, stopId), favoriteStopRadii, favoriteStopNicknames }; return queueSavedDataOperation(next, isRemoving ? { key: `favouriteStop:${stopId}`, resource: "favouriteStop", action: "remove", stopId } : { key: `favouriteStop:${stopId}`, resource: "favouriteStop", action: "upsert", stopId, nickname: next.favoriteStopNicknames[stopId] ?? null, alertRadiusMeters: next.favoriteStopRadii[stopId] ?? next.alertRadiusMeters, alertEnabled: true }); }),
    setNativeAlertsEnabled: (enabled) => updatePreferences((current) => ({ ...current, nativeAlertsEnabled: enabled })),
    recordProximityAlert: (key) => updatePreferences((current) => ({ ...current, proximityAlertLog: { ...current.proximityAlertLog, [key]: Date.now() } })),
    setAlertRadiusMeters: (radius) => updatePreferences((current) => ({ ...current, alertRadiusMeters: radius })),
    setNearbyMarkerRadiusMeters: (radius) => updatePreferences((current) => ({ ...current, nearbyMarkerRadiusMeters: radius })),
    setFavoriteStopRadius: (stopId, radius) => updatePreferences((current) => { const next = { ...current, favoriteStopRadii: { ...current.favoriteStopRadii, [stopId]: radius } }; return next.favoriteStops.includes(stopId) ? queueSavedDataOperation(next, { key: `favouriteStop:${stopId}`, resource: "favouriteStop", action: "upsert", stopId, nickname: next.favoriteStopNicknames[stopId] ?? null, alertRadiusMeters: radius, alertEnabled: true }) : next; }),
    setFavoriteStopNickname: (stopId, nickname) => updatePreferences((current) => { const favoriteStopNicknames = { ...current.favoriteStopNicknames }; const normalized = nickname.trim().slice(0, 36); if (normalized) favoriteStopNicknames[stopId] = normalized; else delete favoriteStopNicknames[stopId]; const next = { ...current, favoriteStopNicknames }; return next.favoriteStops.includes(stopId) ? queueSavedDataOperation(next, { key: `favouriteStop:${stopId}`, resource: "favouriteStop", action: "upsert", stopId, nickname: next.favoriteStopNicknames[stopId] ?? null, alertRadiusMeters: next.favoriteStopRadii[stopId] ?? next.alertRadiusMeters, alertEnabled: true }) : next; }),
    setRemoteRegistrationStatus: updateRemoteRegistrationStatus,
    refreshRemoteRegistration: () => setRemoteRegistrationRevision((revision) => revision + 1),
    recordRouteView: (routeId) => updatePreferences((current) => ({ ...current, viewedRoutes: rememberRoute(current.viewedRoutes, routeId) })),
    togglePinnedRoute: (routeId) => updatePreferences((current) => ({ ...current, pinnedRouteIds: toggleId(current.pinnedRouteIds, routeId) })),
    reorderPinnedRoutes: (orderedRouteIds) => updatePreferences((current) => {
      const knownPinned = new Set(current.pinnedRouteIds);
      const reordered = orderedRouteIds.filter((routeId) => knownPinned.has(routeId));
      const remaining = current.pinnedRouteIds.filter((routeId) => !reordered.includes(routeId));
      return { ...current, pinnedRouteIds: [...reordered, ...remaining] };
    }),
    recordRecentSearch: (entry) => updatePreferences((current) => ({ ...current, recentSearches: rememberRecentSearch(current.recentSearches, entry) })),
    clearRecentSearches: () => updatePreferences((current) => ({ ...current, recentSearches: [] })),
    markAlertsRead: () => updatePreferences((current) => ({ ...current, alertsRead: true })),
    setInAppAlertsEnabled: (enabled) => updatePreferences((current) => ({ ...current, inAppAlertsEnabled: enabled })),
    refreshSnapshot: () => setLastRefreshed(new Date().toISOString()),
    replaceSyncedSavedData: (input) => updatePreferences((current) => {
      const favouriteStops = [...new Set([...current.favoriteStops, ...input.favouriteStops.filter((stop) => stop.alertEnabled).map((stop) => stop.stopId)])];
      const locallyRemovedRouteIds = new Set(current.savedDataSyncOutbox.filter((operation): operation is Extract<typeof operation, { resource: "savedRoute" }> => operation.resource === "savedRoute" && operation.action === "remove").map((operation) => operation.routeId));
      const favoriteStopRadii = { ...current.favoriteStopRadii };
      const favoriteStopNicknames = { ...current.favoriteStopNicknames };
      input.favouriteStops.forEach((stop) => { favoriteStopRadii[stop.stopId] = stop.alertRadiusMeters === 500 ? 500 : 1000; if (stop.nickname) favoriteStopNicknames[stop.stopId] = stop.nickname; });
      return { ...current, savedRoutes: [...new Set([...current.savedRoutes, ...input.savedRoutes.filter((routeId) => !locallyRemovedRouteIds.has(routeId))])], savedRoutesCacheUpdatedAt: new Date().toISOString(), favoriteStops: favouriteStops, favoriteStopRadii, favoriteStopNicknames };
    }),
    clearSavedDataSyncOperation: (key) => updatePreferences((current) => ({ ...current, savedDataSyncOutbox: current.savedDataSyncOutbox.filter((item) => item.key !== key) })),
    requestSavedDataSync: () => setSavedDataSyncRequestRevision((revision) => revision + 1),
    requestBackgroundSavedDataSync: () => setSavedDataAutoSyncRevision((revision) => revision + 1),
    setSavedDataSyncStatus,
    setSavedDataSyncFeedback,
    setSavedDataAutoRetry,
    clearLocalCache,
    presentSavedRouteConflict: setSavedRouteConflict,
    resolveSavedRouteConflict: (choice, applyToAll = false) => {
      if (!savedRouteConflict) return;
      if (applyToAll) setRouteConflictBatchChoice(choice);
      const { routeId, serverHasRoute } = savedRouteConflict;
      updatePreferences((current) => {
        const lastSyncedSavedRoutes = serverHasRoute ? [...new Set([...current.lastSyncedSavedRoutes, routeId])] : current.lastSyncedSavedRoutes.filter((id) => id !== routeId);
        if (choice === "local") return { ...current, lastSyncedSavedRoutes };
        return { ...current, savedRoutes: serverHasRoute ? [...new Set([...current.savedRoutes, routeId])] : current.savedRoutes.filter((id) => id !== routeId), savedDataSyncOutbox: current.savedDataSyncOutbox.filter((operation) => operation.key !== `savedRoute:${routeId}`), lastSyncedSavedRoutes, savedRoutesCacheUpdatedAt: new Date().toISOString() };
      });
      const routeLabel = `Route ${routeId.toUpperCase()}`;
      const detail = `${choice === "local" ? "Kept this device’s pending saved-route choice." : "Applied the saved-route choice already present on the server."}${applyToAll ? " This choice will be applied to remaining route conflicts in this sync session." : ""}`;
      updatePreferences((current) => {
        const record: SyncHistoryEntry = { id: `${Date.now()}-conflict-${routeId}`, at: new Date().toISOString(), kind: "conflict", title: `${routeLabel} conflict resolved`, detail };
        return { ...current, syncHistory: [record, ...current.syncHistory].slice(0, 20) };
      });
      setSavedRouteConflict(null);
      setSavedDataAutoSyncRevision((revision) => revision + 1);
    },
    clearRouteConflictBatchChoice: () => setRouteConflictBatchChoice(null),
    recordSyncedSavedRoutes: (routeIds) => updatePreferences((current) => ({ ...current, lastSyncedSavedRoutes: [...new Set(routeIds)] })),
    appendSyncHistory: (entry) => updatePreferences((current) => {
      const record: SyncHistoryEntry = { id: `${Date.now()}-${entry.kind}`, at: new Date().toISOString(), ...entry };
      return { ...current, syncHistory: [record, ...current.syncHistory].slice(0, 20) };
    }),
    recordSavedDataSync: (timestamp) => updatePreferences((current) => ({ ...current, lastSavedDataSyncedAt: timestamp })),
  }), [clearLocalCache, isReady, lastRefreshed, preferences, queueSavedDataOperation, remoteRegistrationRevision, remoteRegistrationStatus, routeConflictBatchChoice, savedDataAutoRetry, savedDataAutoSyncRevision, savedDataCacheRevision, savedDataSyncFeedback, savedDataSyncRequestRevision, savedDataSyncStatus, savedRouteConflict, updatePreferences, updateRemoteRegistrationStatus]);

  return <TransitStoreContext.Provider value={value}>{children}</TransitStoreContext.Provider>;
}

export function useTransitStore() {
  const context = useContext(TransitStoreContext);
  if (!context) throw new Error("useTransitStore must be used within TransitStoreProvider");
  return context;
}
