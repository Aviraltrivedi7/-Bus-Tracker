import { describe, expect, it } from "vitest";
import { verifyFcmConfiguration } from "../server/fcm";

describe("Firebase remote notification configuration", () => {
  it("authenticates the supplied server-side service account with Firebase", async () => {
    await expect(verifyFcmConfiguration()).resolves.toBe(true);
  }, 20_000);
});
