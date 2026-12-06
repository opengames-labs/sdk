import { PROTOCOL_VERSION } from "@opengames-labs/protocol";
import { describe, expect, it } from "vitest";
import { CLIENT_SDK_PROTOCOL_VERSION } from "../src/index.js";

describe("@opengames-labs/client-sdk", () => {
  it("aligns with @opengames-labs/protocol version", () => {
    expect(CLIENT_SDK_PROTOCOL_VERSION).toBe(PROTOCOL_VERSION);
  });
});
