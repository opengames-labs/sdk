import { z } from "zod";

export const sha256Schema = z
  .string()
  .regex(/^[a-f0-9]{64}$/, "Must be a 64-character lowercase hexadecimal SHA-256 digest");

export type Sha256Digest = z.infer<typeof sha256Schema>;

export const runtimeGameEntrySchema = z.object({
  sourceId: z.string().min(1),
  gameId: z.string().min(1),
  version: z.string().min(1),
  sha256: sha256Schema,
  sdkApiMajor: z.int().positive(),
  bundlePath: z.string().min(1),
});

export type RuntimeGameEntry = z.infer<typeof runtimeGameEntrySchema>;

export const runtimeGamesResponseSchema = z.object({
  games: z.array(runtimeGameEntrySchema),
});

export type RuntimeGamesResponse = z.infer<typeof runtimeGamesResponseSchema>;

export const matchSnapshotRequestSchema = z.object({
  sha256: sha256Schema,
  saveSchemaVersion: z.int().positive(),
  ownerEpoch: z.int().positive(),
  expectedRevision: z.int().nonnegative(),
  state: z.record(z.string(), z.unknown()),
});

export type MatchSnapshotRequest = z.infer<typeof matchSnapshotRequestSchema>;

export const matchSnapshotResponseSchema = z.object({
  matchId: z.string().min(1),
  revision: z.int().positive(),
  ownerEpoch: z.int().positive(),
  savedAt: z.iso.datetime(),
});

export type MatchSnapshotResponse = z.infer<typeof matchSnapshotResponseSchema>;

export const matchResultRequestSchema = z.object({
  ownerEpoch: z.int().positive(),
  sha256: sha256Schema,
  outcome: z.record(z.string(), z.unknown()),
});

export type MatchResultRequest = z.infer<typeof matchResultRequestSchema>;

export const matchResultResponseSchema = z.object({
  id: z.string().min(1),
  matchId: z.string().min(1),
  ownerEpoch: z.int().positive(),
  sha256: sha256Schema,
  recordedAt: z.iso.datetime(),
});

export type MatchResultResponse = z.infer<typeof matchResultResponseSchema>;

export const singleplayerSavePutRequestSchema = z.object({
  expectedRevision: z.int().nonnegative(),
  saveSchemaVersion: z.int().positive(),
  sha256: sha256Schema,
  state: z.record(z.string(), z.unknown()),
});

export type SingleplayerSavePutRequest = z.infer<typeof singleplayerSavePutRequestSchema>;

export const singleplayerSavePutResponseSchema = z.object({
  sourceId: z.string().min(1),
  gameId: z.string().min(1),
  userId: z.string().min(1),
  sha256: sha256Schema,
  saveSchemaVersion: z.int().positive(),
  revision: z.int().positive(),
  updatedAt: z.iso.datetime(),
});

export type SingleplayerSavePutResponse = z.infer<typeof singleplayerSavePutResponseSchema>;

export const singleplayerSaveResponseSchema = singleplayerSavePutResponseSchema.extend({
  state: z.record(z.string(), z.unknown()),
});

export type SingleplayerSaveResponse = z.infer<typeof singleplayerSaveResponseSchema>;
