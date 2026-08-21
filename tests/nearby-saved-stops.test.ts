import { describe, expect, it } from "vitest";

import { getNearbySavedStops } from "../lib/nearby-saved-stops";

describe("nearby saved stops", () => {
  it("returns a favourite endpoint only when a public path coordinate is within the selected radius", () => {
    const stops = getNearbySavedStops({ riderLocation: { latitude: 26.45, longitude: 80.33 }, favouriteStopIds: ["iit"], favouriteStopNicknames: { iit: "Campus" }, snapshots: [{ routeCode: "KE1", path: [{ latitude: 26.47, longitude: 80.35 }, { latitude: 26.4505, longitude: 80.3305 }] }], radiusMeters: 1000 });
    expect(stops).toEqual(expect.arrayContaining([expect.objectContaining({ id: "iit", title: "Campus", distanceMeters: expect.any(Number) })]));
  });

  it("does not invent nearby stop coordinates when the live route path is missing or too far away", () => {
    expect(getNearbySavedStops({ riderLocation: { latitude: 26.45, longitude: 80.33 }, favouriteStopIds: ["iit"], favouriteStopNicknames: {}, snapshots: [], radiusMeters: 1000 })).toEqual([]);
  });
});
