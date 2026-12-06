import { SDK_API_MAJOR } from "@opengames-labs/protocol";
import { describe, expect, it } from "vitest";
import { PLUGIN_CLI_SDK_API_MAJOR, runCli } from "../src/index.js";

describe("@opengames-labs/plugin-cli", () => {
  it("aligns with @opengames-labs/protocol SDK API major version", () => {
    expect(PLUGIN_CLI_SDK_API_MAJOR).toBe(SDK_API_MAJOR);
    expect(runCli([])).toBe(0);
  });
});
