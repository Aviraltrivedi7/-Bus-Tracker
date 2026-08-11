import { describe, expect, it } from "vitest";

import { APP_ROOT_BACKGROUND, PREFERRED_COLOR_SCHEME } from "../lib/app-appearance";

describe("app appearance", () => {
  it("locks the application to its intended light transit theme", () => {
    expect(PREFERRED_COLOR_SCHEME).toBe("light");
    expect(APP_ROOT_BACKGROUND).toBe("#F5F8FC");
  });
});
