import { describe, expect, it } from "vitest";
import { createToken, hashToken } from "./tokens";

describe("token helpers", () => {
  it("hashes tokens with SHA-256", () => {
    expect(hashToken("test-token")).toBe(
      "4c5dc9b7708905f77f5e5d16316b5dfb425e68cb326dcd55a860e90a7707031e",
    );
  });

  it("creates a high-entropy token and only exposes its hash for storage", () => {
    const first = createToken();
    const second = createToken();

    expect(first.token).not.toBe(second.token);
    expect(first.tokenHash).toBe(hashToken(first.token));
    expect(first.tokenHash).not.toBe(first.token);
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });
});
