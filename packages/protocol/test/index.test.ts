import { describe, expect, it } from "vitest";
import { PROTOCOL_VERSION, protocolVersionSchema, SDK_API_MAJOR } from "../src/index.js";

describe("@opengames-labs/protocol", () => {
  it("exports v1 protocol and SDK major versions", () => {
    expect(PROTOCOL_VERSION).toBe(1);
    expect(SDK_API_MAJOR).toBe(1);
  });

  it("validates protocolVersionSchema with Zod", () => {
    expect(protocolVersionSchema.parse(1)).toBe(1);
    expect(protocolVersionSchema.safeParse(2).success).toBe(false);
  });
});
