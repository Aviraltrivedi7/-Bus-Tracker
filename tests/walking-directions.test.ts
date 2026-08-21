import { describe, expect, it } from "vitest";

import { getWalkingDirectionsUrls } from "../lib/walking-directions";

describe("walking directions", () => {
  const destination = { latitude: 26.45, longitude: 80.33 };

  it("creates a walking handoff for Apple Maps on iOS", () => {
    expect(getWalkingDirectionsUrls("ios", destination, "IIT").primaryUrl).toBe("http://maps.apple.com/?daddr=26.45,80.33&dirflg=w");
  });

  it("creates a default-handler geo URI on Android and a web fallback", () => {
    const urls = getWalkingDirectionsUrls("android", destination, "Campus stop");
    expect(urls.primaryUrl).toContain("geo:0,0?q=26.45,80.33(Campus%20stop)");
    expect(urls.fallbackUrl).toContain("travelmode=walking");
  });
});
