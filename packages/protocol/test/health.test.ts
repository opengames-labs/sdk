import { describe, expect, it } from "vitest";
import { healthResponseSchema, readinessResponseSchema } from "../src/index.js";

describe("health and readiness schemas", () => {
  it("validates liveness payload", () => {
    expect(healthResponseSchema.parse({ status: "ok" })).toEqual({ status: "ok" });
    expect(healthResponseSchema.safeParse({ status: "not_ready" }).success).toBe(false);
  });

  it("validates readiness payload with and without dependency checks", () => {
    expect(readinessResponseSchema.parse({ status: "ok" })).toEqual({ status: "ok" });
    expect(
      readinessResponseSchema.parse({
        status: "not_ready",
        checks: { postgres: "ok", valkey: "unavailable" },
      }),
    ).toEqual({
      status: "not_ready",
      checks: { postgres: "ok", valkey: "unavailable" },
    });
    expect(
      readinessResponseSchema.safeParse({
        status: "ok",
        checks: { postgres: "unknown" },
      }).success,
    ).toBe(false);
  });
});
