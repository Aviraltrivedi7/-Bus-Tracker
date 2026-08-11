import { describe, expect, it } from "vitest";
import { isPortalRouteCode, parseLiveVehicles, parseRoutePath } from "../server/transit";

describe("public e-bus portal adapter", () => {
  it("permits only the routes published by the portal", () => { expect(isPortalRouteCode("KE1")).toBe(true); expect(isPortalRouteCode("KE16")).toBe(true); expect(isPortalRouteCode("UNKNOWN")).toBe(false); });
  it("strips IMEI-like identifiers and invalid positions from live data", () => { const rows = parseLiveVehicles({ result: [{ lat: "26.38", long: "80.41", bus_number: "UP78GT3453", route: "KE1", imei_number: "866334071974881" }, { lat: 0, long: 0, bus_number: "skip", route: "KE1" }] }); expect(rows).toEqual([{ latitude: 26.38, longitude: 80.41, busNumber: "UP78GT3453", routeCode: "KE1" }]); expect(JSON.stringify(rows)).not.toContain("imei"); });
  it("normalises only valid path points", () => { expect(parseRoutePath({ result: [{ lat: 26.3, long: 80.4 }, { lat: "bad", long: 80.5 }] })).toEqual([{ latitude: 26.3, longitude: 80.4 }]); });
});
