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
