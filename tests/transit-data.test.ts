import { describe, expect, it } from "vitest";
import { findRoutes, getNextPublishedDeparture, getRoute, PORTAL_ROUTE_CODES, routes } from "../lib/transit-data";

describe("source-backed Kanpur route catalogue", () => {
  it("includes every public e-bus portal route code", () => { expect(routes.filter((route) => route.category === "live-ebus").map((route) => route.number)).toEqual([...PORTAL_ROUTE_CODES]); });
  it("supports route and supplied stop searches", () => { expect(findRoutes("KE16").map((route) => route.id)).toContain("ke16"); expect(findRoutes("PSIT").map((route) => route.id)).toEqual(expect.arrayContaining(["psit-1", "psit-2"])); expect(findRoutes("Rawatpur Railway Station").map((route) => route.id)).toContain("psit-2"); });
  it("keeps published stop times and next departures separate from live GPS", () => { const psit = getRoute("psit-1")!; expect(psit.stops).toHaveLength(14); expect(psit.stops.at(-1)?.time).toBe("8:45 AM"); const kctsl = getRoute("kctsl-ng")!; expect(getNextPublishedDeparture(kctsl, new Date("2026-08-12T06:15:00"))).toBe("6:30 AM"); expect(kctsl.fare.label).toBe("Current fare not published"); });
});
