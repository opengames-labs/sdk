import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  CATALOG_VERSION,
  catalogSchema,
  gameIdSchema,
  httpsUrlSchema,
  semverSchema,
} from "./index.js";

const VALID_SHA256 = "a".repeat(64);
const HTTPS_ERR = "Must be a valid HTTPS URL";
const CRED_ERR = "URL must not include embedded credentials";
const PATH_ERR = "URL path must not contain path traversal segments";
const WS_ERR = "URL must not contain whitespace or control characters";

const createRelease = (
  overrides?: Partial<{ version: string; url: string; sha256: string; sizeBytes: number }>,
) => ({
  version: overrides?.version ?? "1.2.0",
  package: {
    url:
      overrides?.url ??
      "https://github.com/opengames-example/grid-duel/releases/download/v1.2.0/grid-duel-1.2.0.tgz",
    sha256: overrides?.sha256 ?? VALID_SHA256,
    sizeBytes: overrides?.sizeBytes ?? 262144,
  },
});

const createGame = (overrides?: Record<string, unknown>) => ({
  id: "grid-duel",
  name: "Grid Duel",
  description: "Two players take turns placing marks on a grid.",
  sourceRepository: "https://github.com/opengames-example/grid-duel",
  releases: [createRelease()],
  ...overrides,
});

const createCatalog = (overrides?: Record<string, unknown>) => ({
  catalogVersion: CATALOG_VERSION,
  name: "Example Catalog",
  games: [createGame()],
  ...overrides,
});

describe("httpsUrlSchema", () => {
  it.each([
    "https://catalog.example.com/catalog.json",
    "https://catalog.example.com?next=a/b%2Fc",
    "https://gitlab.example.com/api/v4/projects/group%2Frepo/repository/files/catalog.json/raw?ref=main",
  ])("accepts valid HTTPS URL %s", (url) => {
    expect(httpsUrlSchema.parse(url)).toBe(url);
  });

  it.each([
    ["http://catalog.example.com/catalog.json", HTTPS_ERR],
    ["file:///etc/passwd", HTTPS_ERR],
    ["https:///catalog.json", HTTPS_ERR],
    ["https://user:pass@catalog.example.com/catalog.json", CRED_ERR],
    ["https://@catalog.example.com/catalog.json", CRED_ERR],
    ["https://catalog.example.com/a/../b/catalog.json", PATH_ERR],
    ["https://catalog.example.com/a/%2e%2e/b/catalog.json", PATH_ERR],
    ["https://catalog.example.com/a/..%2fb/catalog.json", PATH_ERR],
    ["https://catalog.example.com/a/%00/catalog.json", PATH_ERR],
    ["https://catalog.example.com/catalog.json\r\n", WS_ERR],
    ["https://catalog.example.com/catalog.json ", WS_ERR],
    ["https://catalog.example.com\t/catalog.json", WS_ERR],
    ["https:user:pass@catalog.example.com/catalog.json?x=a://b", HTTPS_ERR],
    ["https:catalog.example.com/a/../secret?x=a://b", HTTPS_ERR],
    ["https:catalog.example.com/a/%2e%2e/secret?x=a://b", HTTPS_ERR],
  ])("rejects invalid URL %j", (url, expectedMessage) => {
    const result = httpsUrlSchema.safeParse(url);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe(expectedMessage);
  });

  it("preserves format uri in input and output JSON Schema", () => {
    for (const io of ["input", "output"] as const) {
      expect(z.toJSONSchema(httpsUrlSchema, { io })).toMatchObject({
        type: "string",
        format: "uri",
        maxLength: 2048,
      });
    }
  });
});

describe("gameIdSchema and semverSchema", () => {
  it.each([
    [gameIdSchema, "grid-duel", true],
    [gameIdSchema, "orbit2", true],
    [gameIdSchema, "Grid-Duel", false],
    [gameIdSchema, "../escape", false],
    [gameIdSchema, "-leading-dash", false],
    [semverSchema, "1.2.0", true],
    [semverSchema, "1.0.0-beta.1+build.42", true],
    [semverSchema, "1.0.0-0", true],
    [semverSchema, "1.0.0-alpha.0", true],
    [semverSchema, "1.0.0-0a", true],
    [semverSchema, "1.0.0-01", false],
    [semverSchema, "1.0.0-00", false],
    [semverSchema, "1.0.0-alpha.01", false],
    [semverSchema, "v1.2.0", false],
    [semverSchema, "1.2", false],
    [semverSchema, "../1.0.0", false],
  ])("validates %j -> %s", (schema, input, valid) => {
    expect(schema.safeParse(input).success).toBe(valid);
  });
});

describe("catalogSchema", () => {
  it("accepts a valid v1 catalog and an empty games array", () => {
    const catalog = createCatalog();
    expect(catalogSchema.parse(catalog)).toEqual(catalog);
    const empty = createCatalog({ name: "Empty Catalog", games: [] });
    expect(catalogSchema.parse(empty)).toEqual(empty);
  });

  it.each([
    ["unsupported catalogVersion", createCatalog({ catalogVersion: 2 })],
    ["duplicate game IDs", createCatalog({ games: [createGame(), createGame()] })],
    [
      "duplicate release versions",
      createCatalog({ games: [createGame({ releases: [createRelease(), createRelease()] })] }),
    ],
    [
      "non-HTTPS release URL",
      createCatalog({
        games: [createGame({ releases: [createRelease({ url: "http://example.com/game.tgz" })] })],
      }),
    ],
    [
      "zero sizeBytes",
      createCatalog({ games: [createGame({ releases: [createRelease({ sizeBytes: 0 })] })] }),
    ],
    [
      "invalid sha256",
      createCatalog({
        games: [createGame({ releases: [createRelease({ sha256: "not-a-sha256" })] })],
      }),
    ],
    ["NUL byte in catalog name", createCatalog({ name: "Example\u0000Catalog" })],
    ["NUL byte in game name", createCatalog({ games: [createGame({ name: "Grid\u0000Duel" })] })],
    [
      "NUL byte in game description",
      createCatalog({ games: [createGame({ description: "Bad\u0000description" })] }),
    ],
    ["overlong padded catalog name", createCatalog({ name: `${" ".repeat(120)}x` })],
  ])("rejects %s", (_label, candidate) => {
    expect(catalogSchema.safeParse(candidate).success).toBe(false);
  });
});
