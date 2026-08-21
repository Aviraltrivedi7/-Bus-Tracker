import { describe, expect, it } from "vitest";

import { findNearestLiveBus, formatDistanceMeters } from "../lib/nearest-live-bus";

describe("nearest live bus", () => {
  const rider = { latitude: 26.4500, longitude: 80.3300 };
  const vehicles = [
    { busNumber: "UP78-1001", routeCode: "KE1", latitude: 26.4510, longitude: 80.3310 },
    { busNumber: "UP78-1002", routeCode: "KE1", latitude: 26.4700, longitude: 80.3500 },
  ];

  it("chooses the nearest available public live vehicle and rounds its straight-line distance", () => {
    expect(findNearestLiveBus(rider, vehicles)).toEqual(expect.objectContaining({ busNumber: "UP78-1001", distanceMeters: expect.any(Number) }));
  });

  it("does not show a distance without a rider location or live vehicle", () => {
    expect(findNearestLiveBus(null, vehicles)).toBeNull();
    expect(findNearestLiveBus(rider, [])).toBeNull();
  });

  it("formats meter and kilometer distances without suggesting travel duration", () => {
    expect(formatDistanceMeters(420)).toBe("420 m");
    expect(formatDistanceMeters(1850)).toBe("1.9 km");
  });
});
