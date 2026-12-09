import { z } from "zod";

/**
 * Response payload for unauthenticated liveness probes (`GET /healthz`).
 */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const readinessCheckStatusSchema = z.enum(["ok", "unavailable"]);

export type ReadinessCheckStatus = z.infer<typeof readinessCheckStatusSchema>;

/**
 * Response payload for unauthenticated readiness probes (`GET /readyz`).
 * Optional per-dependency checks are populated as backing services are wired.
 */
export const readinessResponseSchema = z.object({
  status: z.enum(["ok", "not_ready"]),
  checks: z.record(z.string(), readinessCheckStatusSchema).optional(),
});

export type ReadinessResponse = z.infer<typeof readinessResponseSchema>;
