import { z } from "zod";

/**
 * Catalog format: a JSON document (`catalog.json`) served over HTTPS that lists games and the
 * `.tgz` release archives an OpenGames instance can install. Instances sync catalogs from
 * registered sources and verify every archive against the `sha256`, `sizeBytes` and
 * `sdkApiMajor` declared here before installing it.
 */
export const CATALOG_SCHEMA_VERSION = 1 as const;

/**
 * Where the JSON Schema generated from {@link catalogSchema} is published. Catalog authors can
 * point a catalog's `$schema` at it for editor validation; the platform ignores `$schema`.
 */
export const CATALOG_JSON_SCHEMA_URL =
  "https://raw.githubusercontent.com/opengames-labs/sdk/main/packages/protocol/schemas/catalog.v1.schema.json";

// HTTPS only, and no `user:pass@` credentials in the authority.
const HTTPS_URL_PATTERN = /^https:\/\/[^/?#@\s]+(?:[/?#]\S*)?$/;
const IMAGE_URL_PATTERN =
  /^https:\/\/[^/?#@\s]+\/[^?#\s]*\.(?:[pP][nN][gG]|[jJ][pP][eE]?[gG])(?:[?#]\S*)?$/;

// Semantic Versioning 2.0.0 without build metadata (it has no precedence, so it can't order releases).
const PRERELEASE_ID = String.raw`(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)`;
export const CATALOG_VERSION_PATTERN = new RegExp(
  String.raw`^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(${PRERELEASE_ID}(?:\.${PRERELEASE_ID})*))?$`,
);

const httpsUrlSchema = z.string().max(2048).regex(HTTPS_URL_PATTERN, "Must be an https:// URL");

export const gameIdSchema = z
  .string()
  .regex(
    /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/,
    "Must be 1-64 lowercase letters, digits or hyphens, not starting or ending with a hyphen",
  )
  .describe("Stable identifier of the game. Must match the id in the archive's manifest.");

export const catalogVersionStringSchema = z
  .string()
  .max(128)
  .regex(CATALOG_VERSION_PATTERN, "Must be a semantic version such as 1.2.3 or 1.2.3-rc.1")
  .describe(
    "Semantic version without a leading v. Must match the version in the archive's manifest.",
  );

export const catalogVersionSchema = z.strictObject({
  version: catalogVersionStringSchema,
  sdkApiMajor: z
    .int()
    .min(1)
    .describe("Major version of the OpenGames SDK API the release is built against."),
  url: httpsUrlSchema.describe("HTTPS download URL of the .tgz release archive."),
  sha256: z
    .string()
    .regex(/^[0-9a-f]{64}$/, "Must be a lowercase hex SHA-256 digest")
    .describe("SHA-256 of the .tgz archive, lowercase hex."),
  sizeBytes: z.int().min(1).describe("Exact size of the .tgz archive in bytes."),
  publishedAt: z.iso.datetime().optional(),
});

export type CatalogVersion = z.infer<typeof catalogVersionSchema>;

export const gamePermissionIdSchema = z
  .string()
  .regex(
    /^[a-z][a-zA-Z0-9]{0,63}$/,
    "Must be a camelCase identifier of up to 64 letters and digits, such as startMatch",
  )
  .describe("Identifier the game checks before allowing the action, such as startMatch.");

export type GamePermissionId = z.infer<typeof gamePermissionIdSchema>;

export const editablePermissionSchema = z.strictObject({
  id: gamePermissionIdSchema,
  name: z.string().min(1).max(100).describe("Short label shown to admins, such as Start matches."),
  description: z.string().max(500).optional().describe("What the permission lets a user do."),
});

export type EditablePermission = z.infer<typeof editablePermissionSchema>;

export const catalogGameSchema = z
  .strictObject({
    id: gameIdSchema,
    name: z.string().min(1).max(100),
    description: z.string().max(1000).optional(),
    homepage: httpsUrlSchema.optional(),
    coverImage: z
      .string()
      .max(2048)
      .regex(IMAGE_URL_PATTERN, "Must be an https:// URL of a .png, .jpg or .jpeg image")
      .describe("PNG or JPEG preview image, 16:10 (1280x800 recommended).")
      .optional(),
    license: z.string().max(100).describe("SPDX license identifier.").optional(),
    editablePermissions: z
      .array(editablePermissionSchema)
      .max(64)
      .describe(
        "In-game actions an instance admin can grant to individual users for this game, such as starting a match. The game receives the granted ids and decides what they unlock.",
      )
      .optional(),
    versions: z
      .array(catalogVersionSchema)
      .describe(
        "Released versions. A published version is immutable: its url, sha256 and sizeBytes never change.",
      ),
  })
  .superRefine((game, ctx) => {
    const seen = new Set<string>();
    game.versions.forEach((entry, index) => {
      if (seen.has(entry.version)) {
        ctx.addIssue({
          code: "custom",
          path: ["versions", index, "version"],
          message: `Duplicate version ${entry.version}`,
        });
      }
      seen.add(entry.version);
    });
    const seenPermissions = new Set<string>();
    game.editablePermissions?.forEach((permission, index) => {
      if (seenPermissions.has(permission.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["editablePermissions", index, "id"],
          message: `Duplicate permission ${permission.id}`,
        });
      }
      seenPermissions.add(permission.id);
    });
  });

export type GameSchema = z.infer<typeof catalogGameSchema>;

export const catalogSchema = z
  .strictObject({
    $schema: z.string().optional(),
    schemaVersion: z.literal(CATALOG_SCHEMA_VERSION),
    games: z.array(catalogGameSchema),
  })
  .superRefine((catalog, ctx) => {
    const seen = new Set<string>();
    catalog.games.forEach((game, index) => {
      if (seen.has(game.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["games", index, "id"],
          message: `Duplicate game id ${game.id}`,
        });
      }
      seen.add(game.id);
    });
  })
  .meta({
    title: "OpenGames catalog",
    description: "Games and their .tgz releases that an OpenGames instance can install.",
  });

export type Catalog = z.infer<typeof catalogSchema>;

/** The catalog format as a JSON Schema (draft 2020-12), for non-TypeScript tooling and editors. */
export function catalogJsonSchema(): Record<string, unknown> {
  const { $schema, ...rest } = z.toJSONSchema(catalogSchema, { io: "input" });
  return { $schema, $id: CATALOG_JSON_SCHEMA_URL, ...rest };
}

/**
 * Orders two catalog versions by Semantic Versioning precedence: negative if `a` is older,
 * positive if newer, `0` if equal. A pre-release sorts before its release.
 */
export function compareCatalogVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa.core[i] as number) - (pb.core[i] as number);
    if (diff !== 0) return Math.sign(diff);
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  for (let i = 0; i < Math.min(pa.pre.length, pb.pre.length); i++) {
    const x = pa.pre[i] as string;
    const y = pb.pre[i] as string;
    if (x === y) continue;
    const xNum = /^\d+$/.test(x);
    const yNum = /^\d+$/.test(y);
    if (xNum && yNum) return Math.sign(Number(x) - Number(y));
    if (xNum !== yNum) return xNum ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return Math.sign(pa.pre.length - pb.pre.length);
}

function parseVersion(version: string): { core: number[]; pre: string[] } {
  const match = CATALOG_VERSION_PATTERN.exec(version);
  if (!match) throw new TypeError(`Not a catalog version: ${version}`);
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    pre: match[4] === undefined ? [] : match[4].split("."),
  };
}
