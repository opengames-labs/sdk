import { describe, expect, it } from "vitest";
import {
  apiErrorEnvelopeSchema,
  createErrorEnvelope,
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  errorCodeSchema,
  OpenGamesError,
} from "../src/index.js";

describe("canonical error envelope", () => {
  it("accepts every canonical error code", () => {
    for (const code of ERROR_CODES) {
      expect(errorCodeSchema.parse(code)).toBe(code);
    }
  });

  it("rejects unknown error codes", () => {
    expect(errorCodeSchema.safeParse("UNKNOWN_CODE").success).toBe(false);
  });

  it("validates a full error envelope with requestId and details", () => {
    const envelope = createErrorEnvelope({
      code: "CONFLICT_REVISION_MISMATCH",
      message: "Expected revision 7 does not match current revision 8.",
      requestId: "req_01JXYZ",
      details: { expectedRevision: 7, currentRevision: 8 },
    });

    expect(apiErrorEnvelopeSchema.parse(envelope)).toEqual({
      error: {
        code: "CONFLICT_REVISION_MISMATCH",
        message: "Expected revision 7 does not match current revision 8.",
        requestId: "req_01JXYZ",
        details: { expectedRevision: 7, currentRevision: 8 },
      },
    });
  });

  it("omits undefined optional fields when building an envelope", () => {
    const envelope = createErrorEnvelope({
      code: "BRIDGE_ORIGIN_INVALID",
      message: "Origin mismatch during handshake.",
    });

    expect(Object.keys(envelope.error)).toEqual(["code", "message"]);
    expect(apiErrorEnvelopeSchema.parse(envelope)).toEqual({
      error: {
        code: "BRIDGE_ORIGIN_INVALID",
        message: "Origin mismatch during handshake.",
      },
    });
  });

  it("rejects empty messages and empty requestIds", () => {
    expect(
      apiErrorEnvelopeSchema.safeParse({
        error: { code: "INTERNAL_ERROR", message: "" },
      }).success,
    ).toBe(false);

    expect(
      apiErrorEnvelopeSchema.safeParse({
        error: { code: "INTERNAL_ERROR", message: "boom", requestId: "" },
      }).success,
    ).toBe(false);
  });

  it("maps every canonical error code to a valid HTTP status", () => {
    for (const code of ERROR_CODES) {
      expect(ERROR_HTTP_STATUS[code]).toBeGreaterThanOrEqual(400);
      expect(ERROR_HTTP_STATUS[code]).toBeLessThan(600);
    }
  });

  it("round-trips OpenGamesError to and from canonical envelopes", () => {
    const error = new OpenGamesError("CONFLICT_REVISION_MISMATCH", "Stale revision.", {
      details: { expectedRevision: 2, currentRevision: 3 },
    });

    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(409);

    const envelope = error.toEnvelope("req_123");
    expect(apiErrorEnvelopeSchema.parse(envelope)).toEqual({
      error: {
        code: "CONFLICT_REVISION_MISMATCH",
        message: "Stale revision.",
        requestId: "req_123",
        details: { expectedRevision: 2, currentRevision: 3 },
      },
    });

    const hydrated = OpenGamesError.fromEnvelope(envelope, 409);
    expect(hydrated.code).toBe("CONFLICT_REVISION_MISMATCH");
    expect(hydrated.statusCode).toBe(409);
    expect(hydrated.requestId).toBe("req_123");
    expect(hydrated.details).toEqual({ expectedRevision: 2, currentRevision: 3 });
  });
});
