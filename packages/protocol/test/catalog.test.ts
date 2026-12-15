import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CATALOG_JSON_SCHEMA_URL,
  type Catalog,
  catalogJsonSchema,
  catalogSchema,
  compareCatalogVersions,
} from "../src/index.js";

const SHA = "f506ee6b0766b26941945a43db79b57ed23049e078c11aff79bb7be1e414149e";

function catalog(overrides: { game?: object; version?: object; root?: object } = {}): unknown {
  return {
    $schema: CATALOG_JSON_SCHEMA_URL,
    schemaVersion: 1,
    games: [
      {
        id: "example-game",
        name: "Example Game",
        coverImage: "https://example.org/assets/cover.png",
        versions: [
          {
            version: "0.1.0",
            sdkApiMajor: 1,
            url: "https://example.org/releases/example-game-0.1.0.tgz",
            sha256: SHA,
            sizeBytes: 180,
            publishedAt: "2026-12-11T16:46:55Z",
            ...overrides.version,
          },
        ],
        ...overrides.game,
      },
    ],
    ...overrides.root,
  };
}

const issuePaths = (input: unknown) =>
  catalogSchema.safeParse(input).error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("catalogSchema", () => {
  it("accepts a valid catalog", () => {
    const parsed: Catalog = catalogSchema.parse(catalog());
    expect(parsed.games[0]?.versions[0]?.sha256).toBe(SHA);
  });

  it("accepts a game without versions and the optional fields left out", () => {
    const input = { schemaVersion: 1, games: [{ id: "a", name: "A", versions: [] }] };
    expect(catalogSchema.safeParse(input).success).toBe(true);
  });

  it.each([
    ["http URL", { version: { url: "http://example.org/a.tgz" } }, "games.0.versions.0.url"],
    [
      "URL credentials",
      { version: { url: "https://u:p@example.org/a.tgz" } },
      "games.0.versions.0.url",
    ],
    ["uppercase sha256", { version: { sha256: SHA.toUpperCase() } }, "games.0.versions.0.sha256"],
    ["zero sizeBytes", { version: { sizeBytes: 0 } }, "games.0.versions.0.sizeBytes"],
    ["fractional sdkApiMajor", { version: { sdkApiMajor: 1.5 } }, "games.0.versions.0.sdkApiMajor"],
    ["leading v", { version: { version: "v0.1.0" } }, "games.0.versions.0.version"],
    ["build metadata", { version: { version: "0.1.0+build.1" } }, "games.0.versions.0.version"],
    ["gif cover", { game: { coverImage: "https://example.org/cover.gif" } }, "games.0.coverImage"],
    ["http cover", { game: { coverImage: "http://example.org/cover.png" } }, "games.0.coverImage"],
    ["uppercase id", { game: { id: "Example" } }, "games.0.id"],
    ["unknown key", { version: { sha265: SHA } }, "games.0.versions.0"],
    ["schemaVersion 2", { root: { schemaVersion: 2 } }, "schemaVersion"],
  ])("rejects %s", (_name, overrides, path) => {
    expect(issuePaths(catalog(overrides))).toContain(path);
  });

  it.each(["https://example.org/cover.JPG", "https://example.org/a/cover.jpeg?v=2"])(
    "accepts cover image %s",
    (coverImage) => {
      expect(catalogSchema.safeParse(catalog({ game: { coverImage } })).success).toBe(true);
    },
  );

  it("accepts editable permissions", () => {
    const editablePermissions = [
      { id: "startMatch", name: "Start matches", description: "Start a match for the lobby." },
      { id: "modifyMaxLobbySize", name: "Change lobby size" },
    ];
    const parsed = catalogSchema.parse(catalog({ game: { editablePermissions } }));
    expect(parsed.games[0]?.editablePermissions).toEqual(editablePermissions);
  });

  it.each([
    ["kebab-case", "start-match"],
    ["PascalCase", "StartMatch"],
    ["leading digit", "1start"],
    ["empty", ""],
  ])("rejects a %s permission id", (_name, id) => {
    const game = { editablePermissions: [{ id, name: "Start" }] };
    expect(issuePaths(catalog({ game }))).toContain("games.0.editablePermissions.0.id");
  });

  it("rejects duplicate permission ids and unknown permission keys", () => {
    const game = {
      editablePermissions: [
        { id: "startMatch", name: "Start" },
        { id: "startMatch", name: "Start again" },
        { id: "kick", name: "Kick", scope: "lobby" },
      ],
    };
    expect(issuePaths(catalog({ game }))).toEqual([
      "games.0.editablePermissions.2",
      "games.0.editablePermissions.1.id",
    ]);
  });

  it("rejects duplicate versions and duplicate game ids", () => {
    const input = catalog() as Catalog;
    const game = input.games[0];
    if (!game) throw new Error("fixture has no game");
    game.versions.push({ ...(game.versions[0] as Catalog["games"][0]["versions"][0]) });
    input.games.push({ ...game, versions: [] });
    expect(issuePaths(input)).toEqual(["games.0.versions.1.version", "games.1.id"]);
  });
});

describe("compareCatalogVersions", () => {
  it("orders versions by Semantic Versioning precedence", () => {
    const ordered = [
      "0.9.0",
      "1.0.0-alpha",
      "1.0.0-alpha.1",
      "1.0.0-alpha.beta",
      "1.0.0-beta",
      "1.0.0-beta.2",
      "1.0.0-beta.11",
      "1.0.0-rc.1",
      "1.0.0",
      "1.2.0",
      "1.10.0",
    ];
    const shuffled = [...ordered].reverse();
    expect(shuffled.sort(compareCatalogVersions)).toEqual(ordered);
    expect(compareCatalogVersions("1.0.0", "1.0.0")).toBe(0);
  });

  it("throws on a string that is not a catalog version", () => {
    expect(() => compareCatalogVersions("latest", "1.0.0")).toThrow(TypeError);
  });
});

describe("catalog JSON Schema", () => {
  it("matches the committed schemas/catalog.v1.schema.json (run generate:schemas to update)", () => {
    const committed = JSON.parse(
      readFileSync(new URL("../schemas/catalog.v1.schema.json", import.meta.url), "utf8"),
    );
    expect(committed).toEqual(catalogJsonSchema());
    expect(committed.$id).toBe(CATALOG_JSON_SCHEMA_URL);
  });
});
