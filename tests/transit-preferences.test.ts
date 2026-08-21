import { describe, expect, it } from "vitest";
import { defaultTransitPreferences, mergeTransitPreferences, rememberRecentSearch, toggleId } from "../lib/transit-preferences";

describe("favourite stop preferences", () => {
  it("adds and removes a favourite stop without duplicates", () => {
    expect(toggleId([], "rawatpur-railway-station-including-company-bagh-azad-nagar")).toEqual(["rawatpur-railway-station-including-company-bagh-azad-nagar"]);
    expect(toggleId(["psit"], "psit")).toEqual([]);
  });

  it("merges older persisted route preferences with the new favourite-stop field", () => {
    const merged = mergeTransitPreferences({ savedRoutes: ["ke1"] });
    expect(merged).toEqual({ ...defaultTransitPreferences, savedRoutes: ["ke1"] });
    expect(merged.favoriteStops).toEqual([]);
  });

  it("keeps a selected 500 m or 1 km alert radius in persisted preferences", () => {
    expect(mergeTransitPreferences({ alertRadiusMeters: 500 }).alertRadiusMeters).toBe(500);
    expect(mergeTransitPreferences({ alertRadiusMeters: 1000 }).alertRadiusMeters).toBe(1000);
  });

  it("persists the selected nearby saved-transit marker radius", () => {
    expect(mergeTransitPreferences({ nearbyMarkerRadiusMeters: 2000 }).nearbyMarkerRadiusMeters).toBe(2000);
    expect(mergeTransitPreferences({}).nearbyMarkerRadiusMeters).toBe(4000);
  });

  it("keeps the six most recent unique route and stop search selections", () => {
    const items = rememberRecentSearch([{ id: "ke1", kind: "route", label: "Sanjeev Nagar → IIT", detail: "Live GPS route" }], { id: "iit", kind: "stop", label: "IIT", detail: "2 imported routes" });
    const bumped = rememberRecentSearch(items, { id: "ke1", kind: "route", label: "Sanjeev Nagar → IIT", detail: "Live GPS route" });
    expect(bumped).toEqual([expect.objectContaining({ id: "ke1", kind: "route" }), expect.objectContaining({ id: "iit", kind: "stop" })]);
  });

  it("migrates persisted preferences with no pinned-route field and retains pinned route IDs", () => {
    expect(mergeTransitPreferences({}).pinnedRouteIds).toEqual([]);
    expect(mergeTransitPreferences({ pinnedRouteIds: ["ke1"] }).pinnedRouteIds).toEqual(["ke1"]);
  });

  it("retains an explicitly persisted pinned-route ordering", () => {
    expect(mergeTransitPreferences({ pinnedRouteIds: ["ke2", "ke1"] }).pinnedRouteIds).toEqual(["ke2", "ke1"]);
  });

  it("keeps per-stop radius overrides alongside the global default", () => {
    expect(mergeTransitPreferences({ favoriteStopRadii: { "sanjeev-nagar": 500 } }).favoriteStopRadii).toEqual({ "sanjeev-nagar": 500 });
  });
  it("persists and reads favourite-stop nicknames", () => {
    expect(mergeTransitPreferences({ favoriteStopNicknames: { "sanjeev-nagar": "Home stop" } }).favoriteStopNicknames["sanjeev-nagar"]).toBe("Home stop");
  });
  it("adds an empty sync outbox to preferences saved before server sync existed", () => {
    expect(mergeTransitPreferences({ savedRoutes: ["ke1"] }).savedDataSyncOutbox).toEqual([]);
  });
  it("persists the last successful server synchronization time", () => {
    expect(mergeTransitPreferences({ lastSavedDataSyncedAt: "2026-08-13T10:00:00.000Z" }).lastSavedDataSyncedAt).toBe("2026-08-13T10:00:00.000Z");
  });
  it("preserves saved-route cache freshness for offline route editing", () => {
    expect(mergeTransitPreferences({ savedRoutes: ["ke1"], savedRoutesCacheUpdatedAt: "2026-08-13T10:20:00.000Z" }).savedRoutesCacheUpdatedAt).toBe("2026-08-13T10:20:00.000Z");
  });
  it("persists the saved-route baseline used for future conflict checks", () => {
    expect(mergeTransitPreferences({ lastSyncedSavedRoutes: ["ke1", "ke2"] }).lastSyncedSavedRoutes).toEqual(["ke1", "ke2"]);
  });
  it("preserves bounded user-visible sync history entries", () => {
    const history = [{ id: "sync-1", at: "2026-08-13T10:40:00.000Z", kind: "success" as const, title: "Manual sync completed", detail: "Saved routes updated." }];
    expect(mergeTransitPreferences({ syncHistory: history }).syncHistory).toEqual(history);
  });
});
