import { describe, expect, it } from "vitest";

import { findRoutes, getRoute, getRouteVehicles, getStop } from "../lib/transit-data";
import { defaultTransitPreferences, mergeTransitPreferences, rememberRoute, toggleId } from "../lib/transit-preferences";

describe("Kanpur transit catalogue", () => {
  it("finds routes by route code, English destination, and stop name", () => {
    expect(findRoutes("K1").map((route) => route.id)).toContain("k1");
    expect(findRoutes("IIT Kanpur").map((route) => route.id)).toContain("k1");
    expect(findRoutes("Kanpur Central").map((route) => route.id)).toContain("k2");
  });

  it("keeps every vehicle connected to an existing route and next stop", () => {
    for (const vehicle of getRouteVehicles("k1")) {
      expect(getRoute(vehicle.routeId)).toBeDefined();
      expect(getStop(vehicle.nextStopId)).toBeDefined();
      expect(vehicle.minutesAway).toBeGreaterThan(0);
    }
  });
});

describe("local rider preferences", () => {
  it("toggles a saved route without duplicates", () => {
    expect(toggleId([], "k1")).toEqual(["k1"]);
    expect(toggleId(["k1"], "k1")).toEqual([]);
  });

  it("remembers recent routes in recency order and preserves a bounded history", () => {
    expect(rememberRoute(["k2", "k1"], "k1")).toEqual(["k1", "k2"]);
    expect(rememberRoute(["k6", "k5", "k4", "k3", "k2", "k1"], "k7")).toEqual(["k7", "k6", "k5", "k4", "k3", "k2"]);
  });

  it("merges partial persisted data with safe defaults", () => {
    expect(mergeTransitPreferences({ savedRoutes: ["k1"] })).toEqual({ ...defaultTransitPreferences, savedRoutes: ["k1"] });
  });
});
