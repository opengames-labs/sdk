import { describe, expect, it } from "vitest";
import {
  matchResultRequestSchema,
  matchResultResponseSchema,
  matchSnapshotRequestSchema,
  matchSnapshotResponseSchema,
  runtimeGamesResponseSchema,
  sha256Schema,
  singleplayerSavePutRequestSchema,
  singleplayerSavePutResponseSchema,
  singleplayerSaveResponseSchema,
} from "./index.js";

const VALID_SHA256 = "a".repeat(64);
const VALID_ISO_DATE = "2026-12-06T12:00:00.000Z";

describe("sha256Schema", () => {
  it("accepts 64 lowercase hex characters and rejects malformed digests", () => {
    expect(sha256Schema.parse(VALID_SHA256)).toBe(VALID_SHA256);
    expect(sha256Schema.safeParse("A".repeat(64)).success).toBe(false);
    expect(sha256Schema.safeParse("a".repeat(63)).success).toBe(false);
    expect(sha256Schema.safeParse(`${"a".repeat(63)}g`).success).toBe(false);
  });
});

describe("runtime games schemas", () => {
  it("validates installed game list responses", () => {
    const valid = {
      games: [
        {
          sourceId: "cat-official",
          gameId: "grid-duel",
          version: "1.2.0",
          sha256: VALID_SHA256,
          sdkApiMajor: 1,
          bundlePath: `/internal/runtime/v1/bundles/${VALID_SHA256}`,
        },
      ],
    };

    expect(runtimeGamesResponseSchema.parse(valid)).toEqual(valid);
    expect(runtimeGamesResponseSchema.parse({ games: [] })).toEqual({ games: [] });
  });

  it("rejects non-positive sdkApiMajor and malformed digests", () => {
    expect(
      runtimeGamesResponseSchema.safeParse({
        games: [
          {
            sourceId: "cat-official",
            gameId: "grid-duel",
            version: "1.0.0",
            sha256: VALID_SHA256,
            sdkApiMajor: 0,
            bundlePath: "/internal/runtime/v1/bundles/test",
          },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("match snapshot and result schemas", () => {
  it("validates snapshot write request and response", () => {
    const matchId = "0194f2d8-0000-7000-8000-000000000002";
    const request = {
      sha256: VALID_SHA256,
      saveSchemaVersion: 1,
      ownerEpoch: 3,
      expectedRevision: 0,
      state: { board: ["X", null, "O"], remainingTurnMs: 32000 },
    };

    expect(matchSnapshotRequestSchema.parse(request)).toEqual(request);
    expect(
      matchSnapshotResponseSchema.parse({
        matchId,
        revision: 1,
        ownerEpoch: 3,
        savedAt: VALID_ISO_DATE,
      }),
    ).toEqual({
      matchId,
      revision: 1,
      ownerEpoch: 3,
      savedAt: VALID_ISO_DATE,
    });
  });

  it("rejects invalid snapshot fencing values and non-object state", () => {
    const base = {
      sha256: VALID_SHA256,
      saveSchemaVersion: 1,
      ownerEpoch: 1,
      expectedRevision: 0,
      state: {},
    };

    expect(matchSnapshotRequestSchema.safeParse({ ...base, ownerEpoch: 0 }).success).toBe(false);
    expect(matchSnapshotRequestSchema.safeParse({ ...base, expectedRevision: -1 }).success).toBe(
      false,
    );
    expect(matchSnapshotRequestSchema.safeParse({ ...base, saveSchemaVersion: 0 }).success).toBe(
      false,
    );
    expect(matchSnapshotRequestSchema.safeParse({ ...base, state: "raw-string" }).success).toBe(
      false,
    );
  });

  it("validates match result request and response", () => {
    const request = {
      ownerEpoch: 2,
      sha256: VALID_SHA256,
      outcome: { winnerId: "player-1", score: 10 },
    };

    expect(matchResultRequestSchema.parse(request)).toEqual(request);
    expect(
      matchResultResponseSchema.parse({
        id: "result-1",
        matchId: "match-1",
        ownerEpoch: 2,
        sha256: VALID_SHA256,
        recordedAt: VALID_ISO_DATE,
      }),
    ).toEqual({
      id: "result-1",
      matchId: "match-1",
      ownerEpoch: 2,
      sha256: VALID_SHA256,
      recordedAt: VALID_ISO_DATE,
    });
    expect(matchResultRequestSchema.safeParse({ ...request, ownerEpoch: 0 }).success).toBe(false);
  });
});

describe("singleplayer save schemas", () => {
  it("validates save GET and PUT payloads", () => {
    const putRequest = {
      expectedRevision: 0,
      saveSchemaVersion: 1,
      sha256: VALID_SHA256,
      state: { level: 3, coins: 42 },
    };
    expect(singleplayerSavePutRequestSchema.parse(putRequest)).toEqual(putRequest);

    const putResponse = {
      sourceId: "cat-official",
      gameId: "orbit-solo",
      userId: "user-1",
      sha256: VALID_SHA256,
      saveSchemaVersion: 1,
      revision: 1,
      updatedAt: VALID_ISO_DATE,
    };
    expect(singleplayerSavePutResponseSchema.parse(putResponse)).toEqual(putResponse);

    const getResponse = {
      ...putResponse,
      state: { level: 3, coins: 42 },
    };
    expect(singleplayerSaveResponseSchema.parse(getResponse)).toEqual(getResponse);
  });

  it("rejects negative expectedRevision and invalid revision on save response", () => {
    expect(
      singleplayerSavePutRequestSchema.safeParse({
        expectedRevision: -1,
        saveSchemaVersion: 1,
        sha256: VALID_SHA256,
        state: {},
      }).success,
    ).toBe(false);

    expect(
      singleplayerSaveResponseSchema.safeParse({
        sourceId: "cat-official",
        gameId: "orbit-solo",
        userId: "user-1",
        sha256: VALID_SHA256,
        saveSchemaVersion: 1,
        revision: 0,
        state: {},
        updatedAt: VALID_ISO_DATE,
      }).success,
    ).toBe(false);
  });
});
