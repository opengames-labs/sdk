import { z } from "zod";
import { CONTROL_CHAR_RE, freeTextSchema, gameIdSchema, semverSchema } from "./catalog.js";

export const MANIFEST_VERSION = 1 as const;

export const GAME_MODES = ["singleplayer", "multiplayer"] as const;
export const gameModeSchema = z.enum(GAME_MODES);
export type GameMode = z.infer<typeof gameModeSchema>;

export const GAME_RENDERERS = ["javascript", "unity-web", "godot-web"] as const;
export const gameRendererSchema = z.enum(GAME_RENDERERS);
export type GameRenderer = z.infer<typeof gameRendererSchema>;

export const HOSTING_PROFILES = ["web-basic"] as const;
export const hostingProfileSchema = z.enum(HOSTING_PROFILES);
export type HostingProfile = z.infer<typeof hostingProfileSchema>;

export const GAME_CAPABILITIES = [
  "context",
  "multiplayer",
  "savegame",
  "fullscreen",
  "pointer-lock",
] as const;
export const gameCapabilitySchema = z.enum(GAME_CAPABILITIES);
export type GameCapability = z.infer<typeof gameCapabilitySchema>;

const MAX_SETTINGS_SCHEMA_DEPTH = 32;
const FORBIDDEN_SETTINGS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const SETTINGS_REF_KEYS = new Set(["$ref", "$dynamicRef", "$recursiveRef"]);

function isSafeArchivePath(value: string, prefix: string): boolean {
  if (!value.startsWith(`${prefix}/`) || CONTROL_CHAR_RE.test(value) || /[\\?#]/.test(value)) {
    return false;
  }
  return value.split("/").every((segment) => {
    try {
      const d = decodeURIComponent(segment);
      return !!d && d !== "." && d !== ".." && !/[/\\]/.test(d) && !CONTROL_CHAR_RE.test(d);
    } catch {
      return false;
    }
  });
}

const archivePathSchema = (prefix: string, message: string, suffix?: RegExp) =>
  z
    .string()
    .max(256)
    .refine((v) => isSafeArchivePath(v, prefix) && (!suffix || suffix.test(v)), message);

function findSettingsSchemaViolation(value: unknown, depth: number): string | undefined {
  if (depth > MAX_SETTINGS_SCHEMA_DEPTH) return "settingsSchema exceeds maximum nesting depth";
  if (typeof value === "string") {
    return value.includes("\u0000") ? "settingsSchema must not contain NUL bytes" : undefined;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const err = findSettingsSchemaViolation(item, depth + 1);
      if (err) return err;
    }
  } else if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      if (FORBIDDEN_SETTINGS_KEYS.has(key)) {
        return `settingsSchema must not contain forbidden key "${key}"`;
      }
      if (key.includes("\u0000")) return "settingsSchema must not contain NUL bytes";
      if (SETTINGS_REF_KEYS.has(key) && (typeof entry !== "string" || !entry.startsWith("#"))) {
        return `settingsSchema must not contain external ${key} references`;
      }
      const err = findSettingsSchemaViolation(entry, depth + 1);
      if (err) return err;
    }
  }
  return undefined;
}

// Inspect raw keys before z.record strips top-level __proto__ entries
export const embeddedSettingsSchema = z.preprocess(
  (value: Record<string, unknown>, ctx) => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const violation = findSettingsSchemaViolation(value, 0);
      if (violation) {
        ctx.addIssue({ code: "custom", message: violation });
        return z.NEVER;
      }
    }
    return value;
  },
  z.record(z.string(), z.unknown()),
);

export const gamePlayersSchema = z
  .object({ min: z.int().min(1), max: z.int().min(1) })
  .refine((p) => p.max >= p.min, {
    message: "players.max must be greater than or equal to players.min",
    path: ["max"],
  });
export type GamePlayers = z.infer<typeof gamePlayersSchema>;

export const manifestClientSchema = z.object({
  entry: archivePathSchema(
    "client",
    'Must be a safe relative HTML path under "client/" (e.g. client/index.html)',
    /\.html$/,
  ),
  renderer: gameRendererSchema,
  hosting: hostingProfileSchema,
  cover: archivePathSchema("client", 'Must be a safe relative path under "client/"').optional(),
});
export type ManifestClient = z.infer<typeof manifestClientSchema>;

export const manifestServerSchema = z.object({
  entry: archivePathSchema(
    "server",
    'Must be a safe relative ESM path under "server/" (e.g. server/index.mjs)',
    /\.m?js$/,
  ),
  runtime: z.literal("colyseus"),
});
export type ManifestServer = z.infer<typeof manifestServerSchema>;

export const gameManifestSchema = z
  .object({
    manifestVersion: z.literal(MANIFEST_VERSION),
    id: gameIdSchema,
    name: freeTextSchema(120).optional(),
    description: freeTextSchema(1000).optional(),
    version: semverSchema,
    sdkApiMajor: z.int().positive(),
    mode: gameModeSchema,
    players: gamePlayersSchema,
    client: manifestClientSchema,
    server: manifestServerSchema,
    saveSchemaVersion: z.int().positive(),
    capabilities: z
      .array(gameCapabilitySchema)
      .refine(
        (c) => new Set(c).size === c.length,
        "capabilities must not contain duplicate values",
      ),
    settingsSchema: embeddedSettingsSchema,
    license: freeTextSchema(128),
  })
  .superRefine(({ mode, players }, ctx) => {
    if (mode === "singleplayer" && (players.min !== 1 || players.max !== 1)) {
      ctx.addIssue({
        code: "custom",
        path: ["players"],
        message: "Singleplayer games must declare players.min = 1 and players.max = 1",
      });
    }
  });
export type GameManifest = z.infer<typeof gameManifestSchema>;
