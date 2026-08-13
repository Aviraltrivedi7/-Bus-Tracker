export type SavedDataSyncOperation =
  | { key: string; resource: "savedRoute"; action: "save" | "remove"; routeId: string }
  | { key: string; resource: "favouriteStop"; action: "upsert" | "remove"; stopId: string; nickname?: string | null; alertRadiusMeters?: 500 | 1000; alertEnabled?: boolean };

export type TransitPreferences = {
  savedRoutes: string[];
  alertedRoutes: string[];
  favoriteStops: string[];
  nativeAlertsEnabled: boolean;
  proximityAlertLog: Record<string, number>;
  alertRadiusMeters: 500 | 1000;
  favoriteStopRadii: Record<string, 500 | 1000>;
  favoriteStopNicknames: Record<string, string>;
  viewedRoutes: string[];
  alertsRead: boolean;
  inAppAlertsEnabled: boolean;
  savedDataSyncOutbox: SavedDataSyncOperation[];
  lastSavedDataSyncedAt: string | null;
  savedRoutesCacheUpdatedAt: string | null;
  lastSyncedSavedRoutes: string[];
};

export const defaultTransitPreferences: TransitPreferences = {
  savedRoutes: [],
  alertedRoutes: [],
  favoriteStops: [],
  nativeAlertsEnabled: false,
  proximityAlertLog: {},
  alertRadiusMeters: 1000,
  favoriteStopRadii: {},
  favoriteStopNicknames: {},
  viewedRoutes: [],
  alertsRead: false,
  inAppAlertsEnabled: true,
  savedDataSyncOutbox: [],
  lastSavedDataSyncedAt: null,
  savedRoutesCacheUpdatedAt: null,
  lastSyncedSavedRoutes: [],
};

export function toggleId(items: string[], value: string) {
  return items.includes(value) ? items.filter((item) => item !== value) : [value, ...items];
}

export function mergeTransitPreferences(saved: Partial<TransitPreferences> | null | undefined): TransitPreferences {
  return { ...defaultTransitPreferences, ...saved };
}

export function rememberRoute(items: string[], routeId: string) {
  return [routeId, ...items.filter((item) => item !== routeId)].slice(0, 6);
}
