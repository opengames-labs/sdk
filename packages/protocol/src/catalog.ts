import { z } from "zod";
import { sha256Schema } from "./runtime-api.js";

export const CATALOG_VERSION = 1 as const;
export const GAME_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
export const CONTROL_CHAR_RE = /\p{Cc}/u;

export const freeTextSchema = (maxLength: number) =>
  z
    .string()
    .max(maxLength)
    .trim()
    .min(1)
    .refine((v) => !v.includes("\u0000"), "Must not contain NUL bytes");

export const gameIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(GAME_ID_PATTERN, "Must be a lowercase kebab-case identifier (e.g. grid-duel)");
export type GameId = z.infer<typeof gameIdSchema>;

export const semverSchema = z
  .string()
  .min(5)
  .max(64)
  .regex(SEMVER_PATTERN, "Must be a valid Semantic Versioning string (e.g. 1.2.0)");
export type Semver = z.infer<typeof semverSchema>;

function hasUnsafeUrlPath(afterScheme: string): boolean {
  const [beforeQuery = ""] = afterScheme.split(/[?#]/, 1);
  const pathStart = beforeQuery.indexOf("/");
  if (pathStart === -1) return false;
  for (const segment of beforeQuery.slice(pathStart).split("/")) {
    try {
      const d = decodeURIComponent(segment);
      if (d.split("/").includes("..") || d.includes("\\") || CONTROL_CHAR_RE.test(d)) {
        return true;
      }
    } catch {
      return true;
    }
  }
  return false;
}

export const httpsUrlSchema = z
  .string()
  .max(2048)
  .meta({ format: "uri" })
  .refine(
    (v) => !CONTROL_CHAR_RE.test(v) && !/\s/.test(v),
    "URL must not contain whitespace or control characters",
  )
  .pipe(
    z
      .url({ protocol: /^https$/, error: "Must be a valid HTTPS URL" })
      .max(2048)
      .superRefine((value, ctx) => {
        const fail = (message: string) => ctx.addIssue({ code: "custom", message });
        const afterScheme = value.slice(8);
        const [authority = ""] = afterScheme.split(/[/?#]/, 1);
        if (!/^https:\/\//i.test(value) || !authority) return fail("Must be a valid HTTPS URL");
        if (authority.includes("@")) return fail("URL must not include embedded credentials");
        if (value.includes("\\") || hasUnsafeUrlPath(afterScheme)) {
          fail("URL path must not contain path traversal segments");
        }
      }),
  );
export type HttpsUrl = z.infer<typeof httpsUrlSchema>;

export const catalogPackageSchema = z.object({
  url: httpsUrlSchema,
  sha256: sha256Schema,
  sizeBytes: z.int().positive(),
});
export type CatalogPackage = z.infer<typeof catalogPackageSchema>;

export const catalogReleaseSchema = z.object({
  version: semverSchema,
  package: catalogPackageSchema,
});
export type CatalogRelease = z.infer<typeof catalogReleaseSchema>;

export const catalogGameSchema = z
  .object({
    id: gameIdSchema,
    name: freeTextSchema(120),
    description: freeTextSchema(1000).optional(),
    sourceRepository: httpsUrlSchema.optional(),
    coverImage: httpsUrlSchema.optional(),
    releases: z.array(catalogReleaseSchema).min(1),
  })
  .superRefine((game, ctx) => {
    const seen = new Set<string>();
    for (const [i, { version }] of game.releases.entries()) {
      if (seen.has(version)) {
        ctx.addIssue({
          code: "custom",
          path: ["releases", i, "version"],
          message: `Duplicate release version "${version}" for game "${game.id}"`,
        });
      }
      seen.add(version);
    }
  });
export type CatalogGame = z.infer<typeof catalogGameSchema>;

export const catalogSchema = z
  .object({
    catalogVersion: z.literal(CATALOG_VERSION),
    name: freeTextSchema(120),
    games: z.array(catalogGameSchema),
  })
  .superRefine((catalog, ctx) => {
    const seen = new Set<string>();
    for (const [i, { id }] of catalog.games.entries()) {
      if (seen.has(id)) {
        ctx.addIssue({
          code: "custom",
          path: ["games", i, "id"],
          message: `Duplicate game ID "${id}" in catalog`,
        });
      }
      seen.add(id);
    }
  });
export type Catalog = z.infer<typeof catalogSchema>;
