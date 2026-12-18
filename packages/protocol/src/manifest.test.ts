import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  embeddedSettingsSchema,
  gameManifestSchema,
  MANIFEST_VERSION,
  manifestClientSchema,
  manifestServerSchema,
} from "./index.js";

const createManifest = (overrides?: Record<string, unknown>) => ({
  manifestVersion: MANIFEST_VERSION,
  id: "grid-duel",
  name: "Grid Duel",
  description: "Two players take turns placing marks on a grid.",
  version: "1.2.0",
  sdkApiMajor: 1,
  mode: "multiplayer" as const,
  players: { min: 2, max: 2 },
  client: {
    entry: "client/index.html",
    renderer: "javascript" as const,
    hosting: "web-basic" as const,
    cover: "client/assets/cover.png",
  },
  server: { entry: "server/index.mjs", runtime: "colyseus" as const },
  saveSchemaVersion: 1,
  capabilities: ["context", "multiplayer"] as const,
  settingsSchema: {
    type: "object",
    properties: { turnSeconds: { type: "integer", minimum: 10, default: 45 } },
    additionalProperties: false,
  },
  license: "MIT",
  ...overrides,
});

function nest(leaf: Record<string, unknown>, depth: number): Record<string, unknown> {
  let node = leaf;
  for (let i = 0; i < depth; i += 1) node = { nested: node };
  return node;
}

describe("gameManifestSchema", () => {
  it("accepts valid multiplayer and singleplayer manifests", () => {
    const multiplayer = createManifest();
    expect(gameManifestSchema.parse(multiplayer)).toEqual(multiplayer);

    const { name: _n, description: _d, ...base } = createManifest();
    const singleplayer = {
      ...base,
      id: "orbit-solo",
      version: "1.0.0",
      mode: "singleplayer",
      players: { min: 1, max: 1 },
      client: { entry: "client/index.html", renderer: "godot-web", hosting: "web-basic" },
      capabilities: ["context", "savegame", "fullscreen"],
      settingsSchema: { type: "object", properties: {}, additionalProperties: false },
    };
    expect(gameManifestSchema.parse(singleplayer)).toEqual(singleplayer);
  });

  it("emits maxLength 256 for archive path fields in JSON Schema", () => {
    expect(z.toJSONSchema(manifestClientSchema)).toMatchObject({
      properties: {
        entry: { type: "string", maxLength: 256 },
        cover: { type: "string", maxLength: 256 },
      },
    });
    expect(z.toJSONSchema(manifestServerSchema)).toMatchObject({
      properties: { entry: { type: "string", maxLength: 256 } },
    });
  });

  it.each([
    ["singleplayer bounds other than 1..1", { mode: "singleplayer", players: { min: 1, max: 2 } }],
    ["players.max smaller than players.min", { players: { min: 4, max: 2 } }],
    ["unsupported hosting", { client: { ...createManifest().client, hosting: "web-isolated" } }],
    ["duplicate capabilities", { capabilities: ["context", "context"] }],
    ["NUL byte in name", { name: "Grid\u0000Duel" }],
    ["NUL byte in description", { description: "Turn-based\u0000game" }],
    ["NUL byte in license", { license: "MIT\u0000" }],
  ])("rejects %s", (_label, overrides) => {
    expect(gameManifestSchema.safeParse(createManifest(overrides)).success).toBe(false);
  });

  it.each([
    ["client", "entry", "https://evil.test/index.html"],
    ["client", "entry", "/client/index.html"],
    ["client", "entry", "client/../secret.html"],
    ["client", "entry", "client/%2e%2e/secret.html"],
    ["client", "entry", "client/a%2fb/index.html"],
    ["client", "entry", "client/index\r\n.html"],
    ["client", "entry", "client/%00/index.html"],
    ["client", "entry", "client/app.js"],
    ["client", "cover", "../outside.png"],
    ["client", "cover", "client/%2e%2e/outside.png"],
    ["server", "entry", "client/index.mjs"],
    ["server", "entry", "server/../index.mjs"],
    ["server", "entry", "server/index.ts"],
  ] as const)("rejects unsafe %s.%s path %j", (section, field, path) => {
    const base = createManifest();
    const candidate = createManifest({ [section]: { ...base[section], [field]: path } });
    expect(gameManifestSchema.safeParse(candidate).success).toBe(false);
  });

  it("allows internal JSON pointer refs in settingsSchema", () => {
    expect(
      embeddedSettingsSchema.safeParse({
        type: "object",
        $defs: { count: { type: "integer" } },
        properties: {
          rounds: { $ref: "#/$defs/count" },
          dynamicRounds: { $dynamicRef: "#count" },
          recursiveRounds: { $recursiveRef: "#" },
        },
      }).success,
    ).toBe(true);
  });

  it.each([
    ["external $ref URL", { properties: { rounds: { $ref: "https://evil.test/schema.json" } } }],
    ["external relative $ref", { properties: { rounds: { $ref: "./external.json" } } }],
    ["external $dynamicRef", { properties: { rounds: { $dynamicRef: "https://evil.test/s#m" } } }],
    [
      "external $recursiveRef",
      { properties: { rounds: { $recursiveRef: "https://evil.test/s#" } } },
    ],
    ["external $ref in array", { anyOf: [{ $ref: "https://evil.test/schema.json" }] }],
    ["NUL byte in key", { properties: { "bad\u0000key": { type: "string" } } }],
    ["NUL byte in value", { properties: { title: { default: "bad\u0000value" } } }],
    ["NUL byte in $ref", { properties: { rounds: { $ref: "#/$defs/count\u0000" } } }],
    ["nesting depth > 32", nest({ type: "string" }, 33)],
    ["$ref at depth 32", nest({ $ref: "#a" }, 32)],
  ])("rejects settingsSchema with %s", (_label, schema) => {
    expect(embeddedSettingsSchema.safeParse(schema).success).toBe(false);
  });

  it.each([
    '{"__proto__": {"polluted": true}}',
    '{"constructor": {"prototype": {"polluted": true}}}',
    '{"prototype": {"polluted": true}}',
    '{"type": "object", "properties": {"__proto__": {"type": "string"}}}',
    '{"type": "object", "properties": {"nested": {"constructor": {"type": "string"}}}}',
    '{"type": "object", "anyOf": [{"prototype": {"type": "string"}}]}',
  ])("rejects prototype-pollution JSON %s", (rawJson) => {
    expect(embeddedSettingsSchema.safeParse(JSON.parse(rawJson)).success).toBe(false);
  });
});
