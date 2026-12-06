import { SDK_API_MAJOR } from "@opengames-labs/protocol";
import { describe, expect, it } from "vitest";
import { SERVER_SDK_API_MAJOR } from "../src/index.js";

describe("@opengames-labs/server-sdk", () => {
  it("aligns with @opengames-labs/protocol SDK API major version", () => {
    expect(SERVER_SDK_API_MAJOR).toBe(SDK_API_MAJOR);
  });
});
