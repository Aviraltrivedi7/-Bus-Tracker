import { describe, expect, it } from "vitest";

import { findRoutes, getRoute, getStop, historicalFareReference, routes } from "../lib/transit-data";
import { defaultTransitPreferences, mergeTransitPreferences, rememberRoute, toggleId } from "../lib/transit-preferences";

describe("reviewed Kanpur e-bus catalogue", () => {
  it("finds published corridors by code and endpoint", () => {
    expect(findRoutes("KE1").map((route) => route.id)).toContain("ke1");
    expect(findRoutes("IIT Kanpur").map((route) => route.id)).toContain("ke1");
    expect(findRoutes("Ghanta Ghar").map((route) => route.id)).toEqual(expect.arrayContaining(["ke1c", "ke2"]));
  });

  it("keeps every corridor connected to published origin and destination records", () => {
    expect(routes).toHaveLength(4);
    for (const route of routes) {
      expect(getRoute(route.id)).toBe(route);
      expect(getStop(route.originStopId)).toBeDefined();
      expect(getStop(route.destinationStopId)).toBeDefined();
      expect(route.fareStatus).toBe("current-fare-not-published");
    }
  });

  it("keeps historical fare information explicitly separate from current fares", () => {
    expect(historicalFareReference[0]).toEqual({ distance: "0–3 km", fare: "₹3–₹5" });
    expect(historicalFareReference.at(-1)).toEqual({ distance: "36–42 km", fare: "₹42–₹50" });
  });
});

describe("local rider preferences", () => {
  it("toggles a saved route without duplicates", () => { expect(toggleId([], "ke1")).toEqual(["ke1"]); expect(toggleId(["ke1"], "ke1")).toEqual([]); });
  it("remembers recent routes in recency order and preserves a bounded history", () => { expect(rememberRoute(["ke2", "ke1"], "ke1")).toEqual(["ke1", "ke2"]); expect(rememberRoute(["k6", "k5", "k4", "k3", "k2", "k1"], "ke1")).toEqual(["ke1", "k6", "k5", "k4", "k3", "k2"]); });
  it("merges partial persisted data with safe defaults", () => { expect(mergeTransitPreferences({ savedRoutes: ["ke1"] })).toEqual({ ...defaultTransitPreferences, savedRoutes: ["ke1"] }); });
});
