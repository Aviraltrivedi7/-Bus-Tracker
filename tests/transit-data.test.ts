import { describe, expect, it } from "vitest";
import { findRoutes, findStops, getDemoEtaMinutes, getDemoRouteProgress, getDisplayStops, getNextPublishedDeparture, getRoute, getStopDirectoryEntry, PORTAL_ROUTE_CODES, routes } from "../lib/transit-data";

describe("source-backed Kanpur route catalogue", () => {
  it("includes every public e-bus portal route code", () => { expect(routes.filter((route) => route.category === "live-ebus").map((route) => route.number)).toEqual([...PORTAL_ROUTE_CODES]); });
  it("supports route and supplied stop searches", () => { expect(findRoutes("KE16").map((route) => route.id)).toContain("ke16"); expect(findRoutes("PSIT").map((route) => route.id)).toEqual(expect.arrayContaining(["psit-1", "psit-2"])); expect(findRoutes("Rawatpur Railway Station").map((route) => route.id)).toContain("psit-2"); });
  it("keeps published stop times and next departures separate from live GPS", () => { const psit = getRoute("psit-1")!; expect(psit.stops).toHaveLength(14); expect(psit.stops.at(-1)?.time).toBe("8:45 AM"); const kctsl = getRoute("kctsl-ng")!; expect(getNextPublishedDeparture(kctsl, new Date("2026-08-12T06:15:00"))).toBe("6:30 AM"); expect(kctsl.fare.label).toBe("Current fare not published"); });
  it("creates a searchable stop directory linked only to imported routes", () => { const results = findStops("Rawatpur Railway"); expect(results).toHaveLength(1); expect(results[0].routeLinks.map((link) => link.routeId)).toContain("psit-2"); expect(getStopDirectoryEntry(results[0].id)?.name).toContain("Rawatpur Railway Station"); });
  it("labels generated intermediate points as demo-only instead of published ETA", () => { const route = getRoute("ke1")!; expect(getDisplayStops(route).filter((stop) => stop.demoOnly)).toHaveLength(3); });
  it("adjusts demonstration ETA within the intended speed-control range", () => { expect(getDemoEtaMinutes(24, 1)).toBe(24); expect(getDemoEtaMinutes(24, 1.5)).toBe(16); expect(getDemoEtaMinutes(24, 0.5)).toBe(48); });
  it("moves the demo route progress predictably as the speed slider changes", () => { expect(getDemoRouteProgress(0.5)).toBe(10); expect(getDemoRouteProgress(1)).toBe(50); expect(getDemoRouteProgress(1.5)).toBe(90); });
});
