import { describe, expect, it } from "vitest";
import { canSendProximityAlert, findProximityCandidates, getFavouriteEndpointTargets, haversineMeters, PROXIMITY_ALERT_COOLDOWN_MS } from "../lib/proximity-alerts";

describe("favourite-stop proximity alerts", () => {
  const snapshot = { routeCode: "KE1", path: [{ latitude: 26.4, longitude: 80.3 }, { latitude: 26.46, longitude: 80.35 }], vehicles: [{ busNumber: "UP78GT3453", routeCode: "KE1", latitude: 26.401, longitude: 80.301 }] };
  it("uses only a source-backed live route endpoint as the alert anchor", () => {
    expect(getFavouriteEndpointTargets(["sanjeev-nagar"]).map((target) => target.routeCode)).toEqual(expect.arrayContaining(["KE1", "KE8", "KE16"]));
    expect(getFavouriteEndpointTargets(["psit"])).toEqual([]);
  });
  it("creates an alert candidate only when a portal vehicle enters the selected radius", () => {
    const candidates = findProximityCandidates(["sanjeev-nagar"], [snapshot], 500);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({ stopName: "Sanjeev Nagar", routeCode: "KE1", busNumber: "UP78GT3453" });
    expect(findProximityCandidates(["sanjeev-nagar"], [snapshot], 20)).toEqual([]);
  });
  it("applies a per-bus cooldown and calculates geographic distance deterministically", () => {
    expect(haversineMeters(26.4, 80.3, 26.4, 80.3)).toBe(0);
    expect(canSendProximityAlert({}, "sanjeev:KE1:bus", 10_000)).toBe(true);
    expect(canSendProximityAlert({ "sanjeev:KE1:bus": 10_000 }, "sanjeev:KE1:bus", 10_000 + PROXIMITY_ALERT_COOLDOWN_MS - 1)).toBe(false);
    expect(canSendProximityAlert({ "sanjeev:KE1:bus": 10_000 }, "sanjeev:KE1:bus", 10_000 + PROXIMITY_ALERT_COOLDOWN_MS)).toBe(true);
  });
});
