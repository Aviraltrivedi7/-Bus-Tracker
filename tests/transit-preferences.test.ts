import { describe, expect, it } from "vitest";
import { defaultTransitPreferences, mergeTransitPreferences, toggleId } from "../lib/transit-preferences";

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
});
