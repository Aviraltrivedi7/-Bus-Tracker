export type SavedDataSyncOperation =
  | { key: string; resource: "savedRoute"; action: "save" | "remove"; routeId: string }
  | { key: string; resource: "favouriteStop"; action: "upsert" | "remove"; stopId: string; nickname?: string | null; alertRadiusMeters?: 500 | 1000; alertEnabled?: boolean };

export type SyncHistoryEntry = {
  id: string;
  at: string;
  kind: "success" | "failure" | "retry" | "conflict";
  title: string;
  detail: string;
};

export type RecentSearch = {
  id: string;
  kind: "route" | "stop";
  label: string;
  detail: string;
};

export type TransitPreferences = {
  savedRoutes: string[];
  alertedRoutes: string[];
  favoriteStops: string[];
  nativeAlertsEnabled: boolean;
  proximityAlertLog: Record<string, number>;
  alertRadiusMeters: 500 | 1000;
  nearbyMarkerRadiusMeters: 500 | 1000 | 2000 | 3000 | 4000 | 5000;
  favoriteStopRadii: Record<string, 500 | 1000>;
  favoriteStopNicknames: Record<string, string>;
  recentSearches: RecentSearch[];
  pinnedRouteIds: string[];
  viewedRoutes: string[];
  alertsRead: boolean;
  inAppAlertsEnabled: boolean;
  savedDataSyncOutbox: SavedDataSyncOperation[];
  lastSavedDataSyncedAt: string | null;
  savedRoutesCacheUpdatedAt: string | null;
  lastSyncedSavedRoutes: string[];
  syncHistory: SyncHistoryEntry[];
};

export const defaultTransitPreferences: TransitPreferences = {
  savedRoutes: [],
  alertedRoutes: [],
  favoriteStops: [],
  nativeAlertsEnabled: false,
  proximityAlertLog: {},
  alertRadiusMeters: 1000,
  nearbyMarkerRadiusMeters: 4000,
  favoriteStopRadii: {},
  favoriteStopNicknames: {},
  recentSearches: [],
  pinnedRouteIds: [],
  viewedRoutes: [],
  alertsRead: false,
  inAppAlertsEnabled: true,
  savedDataSyncOutbox: [],
  lastSavedDataSyncedAt: null,
  savedRoutesCacheUpdatedAt: null,
  lastSyncedSavedRoutes: [],
  syncHistory: [],
};

export function toggleId(items: string[], value: string) {
  return items.includes(value) ? items.filter((item) => item !== value) : [value, ...items];
}

export function mergeTransitPreferences(saved: Partial<TransitPreferences> | null | undefined): TransitPreferences {
  const migratedPinnedRouteIds = Array.isArray(saved?.pinnedRouteIds)
    ? saved.pinnedRouteIds
    : saved?.recentSearches?.filter((entry) => entry.kind === "route").map((entry) => entry.id) ?? [];
  return { ...defaultTransitPreferences, ...saved, pinnedRouteIds: migratedPinnedRouteIds };
}

export function rememberRoute(items: string[], routeId: string) {
  return [routeId, ...items.filter((item) => item !== routeId)].slice(0, 6);
}

export function rememberRecentSearch(items: RecentSearch[], entry: RecentSearch) {
  return [entry, ...items.filter((item) => item.id !== entry.id || item.kind !== entry.kind)].slice(0, 6);
}
