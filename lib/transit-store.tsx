import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { defaultTransitPreferences, mergeTransitPreferences, rememberRoute, toggleId, type TransitPreferences } from "@/lib/transit-preferences";

type TransitStore = TransitPreferences & {
  isReady: boolean;
  lastRefreshed: string;
  toggleSavedRoute: (routeId: string) => void;
  toggleRouteAlert: (routeId: string) => void;
  toggleFavoriteStop: (stopId: string) => void;
  setNativeAlertsEnabled: (enabled: boolean) => void;
  recordProximityAlert: (key: string) => void;
  setAlertRadiusMeters: (radius: 500 | 1000) => void;
  setFavoriteStopRadius: (stopId: string, radius: 500 | 1000) => void;
  setFavoriteStopNickname: (stopId: string, nickname: string) => void;
  remoteRegistrationStatus: "idle" | "registering" | "registered" | "unavailable" | "error";
  remoteRegistrationRevision: number;
  setRemoteRegistrationStatus: (status: "idle" | "registering" | "registered" | "unavailable" | "error") => void;
  refreshRemoteRegistration: () => void;
  recordRouteView: (routeId: string) => void;
  markAlertsRead: () => void;
  setInAppAlertsEnabled: (enabled: boolean) => void;
  refreshSnapshot: () => void;
};

const STORAGE_KEY = "bus-tracker-pro-preferences-v1";

const TransitStoreContext = createContext<TransitStore | null>(null);

export function TransitStoreProvider({ children }: PropsWithChildren) {
  const [preferences, setPreferences] = useState<TransitPreferences>(defaultTransitPreferences);
  const [isReady, setIsReady] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(() => new Date().toISOString());
  const [remoteRegistrationStatus, setRemoteRegistrationStatus] = useState<"idle" | "registering" | "registered" | "unavailable" | "error">("idle");
  const [remoteRegistrationRevision, setRemoteRegistrationRevision] = useState(0);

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

  const value = useMemo<TransitStore>(() => ({
    ...preferences,
    isReady,
    lastRefreshed,
    remoteRegistrationStatus,
    remoteRegistrationRevision,
    toggleSavedRoute: (routeId) => updatePreferences((current) => ({ ...current, savedRoutes: toggleId(current.savedRoutes, routeId) })),
    toggleRouteAlert: (routeId) => updatePreferences((current) => ({ ...current, alertedRoutes: toggleId(current.alertedRoutes, routeId) })),
    toggleFavoriteStop: (stopId) => updatePreferences((current) => { const isRemoving = current.favoriteStops.includes(stopId); const favoriteStopRadii = { ...current.favoriteStopRadii }; const favoriteStopNicknames = { ...current.favoriteStopNicknames }; if (isRemoving) { delete favoriteStopRadii[stopId]; delete favoriteStopNicknames[stopId]; } return { ...current, favoriteStops: toggleId(current.favoriteStops, stopId), favoriteStopRadii, favoriteStopNicknames }; }),
    setNativeAlertsEnabled: (enabled) => updatePreferences((current) => ({ ...current, nativeAlertsEnabled: enabled })),
    recordProximityAlert: (key) => updatePreferences((current) => ({ ...current, proximityAlertLog: { ...current.proximityAlertLog, [key]: Date.now() } })),
    setAlertRadiusMeters: (radius) => updatePreferences((current) => ({ ...current, alertRadiusMeters: radius })),
    setFavoriteStopRadius: (stopId, radius) => updatePreferences((current) => ({ ...current, favoriteStopRadii: { ...current.favoriteStopRadii, [stopId]: radius } })),
    setFavoriteStopNickname: (stopId, nickname) => updatePreferences((current) => { const favoriteStopNicknames = { ...current.favoriteStopNicknames }; const normalized = nickname.trim().slice(0, 36); if (normalized) favoriteStopNicknames[stopId] = normalized; else delete favoriteStopNicknames[stopId]; return { ...current, favoriteStopNicknames }; }),
    setRemoteRegistrationStatus,
    refreshRemoteRegistration: () => setRemoteRegistrationRevision((revision) => revision + 1),
    recordRouteView: (routeId) => updatePreferences((current) => ({ ...current, viewedRoutes: rememberRoute(current.viewedRoutes, routeId) })),
    markAlertsRead: () => updatePreferences((current) => ({ ...current, alertsRead: true })),
    setInAppAlertsEnabled: (enabled) => updatePreferences((current) => ({ ...current, inAppAlertsEnabled: enabled })),
    refreshSnapshot: () => setLastRefreshed(new Date().toISOString()),
  }), [isReady, lastRefreshed, preferences, remoteRegistrationRevision, remoteRegistrationStatus, updatePreferences]);

  return <TransitStoreContext.Provider value={value}>{children}</TransitStoreContext.Provider>;
}

export function useTransitStore() {
  const context = useContext(TransitStoreContext);
  if (!context) throw new Error("useTransitStore must be used within TransitStoreProvider");
  return context;
}
