import { describe, expect, it } from "vitest";

import { getNearbySavedTransitMarkers } from "../lib/live-map-markers";

describe("live map saved transit markers", () => {
  const path = [{ latitude: 26.45, longitude: 80.33 }, { latitude: 26.47, longitude: 80.35 }];

  it("shows a saved route endpoint only when its public coordinate is near the rider", () => {
    const markers = getNearbySavedTransitMarkers({ riderLocation: { latitude: 26.4505, longitude: 80.3305 }, routeId: "ke1", routeNumber: "KE1", path, savedRouteIds: ["ke1"], favouriteStopIds: [] });
    expect(markers).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "saved-route", title: "Saved route KE1" })]));
  });

  it("does not manufacture nearby markers when the rider is outside the coordinate radius", () => {
    const markers = getNearbySavedTransitMarkers({ riderLocation: { latitude: 28.6139, longitude: 77.209 }, routeId: "ke1", routeNumber: "KE1", path, savedRouteIds: ["ke1"], favouriteStopIds: [] });
    expect(markers).toEqual([]);
  });
});
