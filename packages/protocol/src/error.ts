import { z } from "zod";

/**
 * Canonical v1 machine-readable error codes shared across the REST API,
 * internal Runtime API, Socket.IO acknowledgements, and Host-Bridge.
 *
 * Keep this list in sync with `architecture/ARCHITECTURE.md`.
 */
export const ERROR_CODES = [
  // Auth & RBAC
  "UNAUTHORIZED",
  "FORBIDDEN",
  "INSUFFICIENT_ROLE",
  "RUNTIME_AUTH_INVALID",

  // Validation & Packaging
  "VALIDATION_ERROR",
  "INVALID_MANIFEST",
  "INVALID_ARCHIVE",
  "UNSUPPORTED_SDK_MAJOR",
  "UNSUPPORTED_HOSTING_PROFILE",
  "DIGEST_MISMATCH",

  // Resources & Concurrency
  "NOT_FOUND",
  "ALREADY_EXISTS",
  "CONFLICT_REVISION_MISMATCH",
  "STALE_OWNER_EPOCH",
  "POOL_NOT_READY",
  "POOL_REVISION_MISMATCH",

  // Match, Tickets & Restore
  "MATCH_TICKET_INVALID",
  "MATCH_TICKET_EXPIRED",
  "RUNTIME_ENDPOINT_UNKNOWN",
  "MATCH_RESTORE_SNAPSHOT_MISSING",
  "MATCH_RESTORE_SCHEMA_INCOMPATIBLE",
  "MATCH_RESTORE_PACKAGE_MISSING",

  // Host-Bridge (MessageChannel)
  "BRIDGE_ORIGIN_INVALID",
  "BRIDGE_PROTOCOL_MISMATCH",
  "BRIDGE_CAPABILITY_DENIED",
  "BRIDGE_HANDSHAKE_TIMEOUT",
  "GAME_INIT_FAILED",

  // Operational
  "BAD_REQUEST",
  "METHOD_NOT_ALLOWED",
  "REQUEST_TIMEOUT",
  "PAYLOAD_TOO_LARGE",
  "UNSUPPORTED_MEDIA_TYPE",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "SERVICE_UNAVAILABLE",
] as const;

export const errorCodeSchema = z.enum(ERROR_CODES);

export type ErrorCode = z.infer<typeof errorCodeSchema>;

/**
 * Default HTTP status code for each canonical error code, aligned with
 * `architecture/ARCHITECTURE.md`. Host-Bridge codes do not traverse HTTP
 * directly but retain sensible fallback status codes.
 */
export const ERROR_HTTP_STATUS: Readonly<Record<ErrorCode, number>> = {
  // Auth & RBAC
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  INSUFFICIENT_ROLE: 403,
  RUNTIME_AUTH_INVALID: 401,

  // Validation & Packaging
  VALIDATION_ERROR: 400,
  INVALID_MANIFEST: 422,
  INVALID_ARCHIVE: 422,
  UNSUPPORTED_SDK_MAJOR: 422,
  UNSUPPORTED_HOSTING_PROFILE: 422,
  DIGEST_MISMATCH: 422,

  // Resources & Concurrency
  NOT_FOUND: 404,
  ALREADY_EXISTS: 409,
  CONFLICT_REVISION_MISMATCH: 409,
  STALE_OWNER_EPOCH: 409,
  POOL_NOT_READY: 409,
  POOL_REVISION_MISMATCH: 409,

  // Match, Tickets & Restore
  MATCH_TICKET_INVALID: 401,
  MATCH_TICKET_EXPIRED: 410,
  RUNTIME_ENDPOINT_UNKNOWN: 503,
  MATCH_RESTORE_SNAPSHOT_MISSING: 409,
  MATCH_RESTORE_SCHEMA_INCOMPATIBLE: 409,
  MATCH_RESTORE_PACKAGE_MISSING: 409,

  // Host-Bridge (MessageChannel)
  BRIDGE_ORIGIN_INVALID: 403,
  BRIDGE_PROTOCOL_MISMATCH: 400,
  BRIDGE_CAPABILITY_DENIED: 403,
  BRIDGE_HANDSHAKE_TIMEOUT: 504,
  GAME_INIT_FAILED: 500,

  // Operational
  BAD_REQUEST: 400,
  METHOD_NOT_ALLOWED: 405,
  REQUEST_TIMEOUT: 408,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

/**
 * Optional structured metadata attached to an error (for example, field-level
 * validation issues or revision conflict numbers). Must never include secrets
 * or stack traces.
 */
export const errorDetailsSchema = z.record(z.string(), z.unknown());

export type ErrorDetails = z.infer<typeof errorDetailsSchema>;

export const apiErrorBodySchema = z.object({
  code: errorCodeSchema,
  message: z.string().min(1),
  requestId: z.string().min(1).optional(),
  details: errorDetailsSchema.optional(),
});

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

export const apiErrorEnvelopeSchema = z.object({
  error: apiErrorBodySchema,
});

export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;

export interface CreateErrorEnvelopeInput {
  code: ErrorCode;
  message: string;
  requestId?: string | undefined;
  details?: ErrorDetails | undefined;
}

/**
 * Builds a canonical OpenGames error envelope while omitting undefined optional
 * fields so serialized JSON matches the wire contract cleanly.
 */
export function createErrorEnvelope(input: CreateErrorEnvelopeInput): ApiErrorEnvelope {
  const error: ApiErrorBody = {
    code: input.code,
    message: input.message,
  };

  if (input.requestId !== undefined) {
    error.requestId = input.requestId;
  }

  if (input.details !== undefined) {
    error.details = input.details;
  }

  return { error };
}

export interface OpenGamesErrorOptions {
  statusCode?: number | undefined;
  requestId?: string | undefined;
  details?: ErrorDetails | undefined;
  cause?: unknown;
}

/**
 * Canonical throwable error shared across App (server & web), Runtime, and SDKs.
 * Derives its HTTP status code automatically from `ERROR_HTTP_STATUS[code]`
 * unless an explicit override is supplied.
 */
export class OpenGamesError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly requestId?: string | undefined;
  readonly details?: ErrorDetails | undefined;

  constructor(code: ErrorCode, message: string, options: OpenGamesErrorOptions = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "OpenGamesError";
    this.code = code;
    this.statusCode = options.statusCode ?? ERROR_HTTP_STATUS[code];
    this.requestId = options.requestId;
    this.details = options.details;
  }

  toEnvelope(requestId?: string): ApiErrorEnvelope {
    return createErrorEnvelope({
      code: this.code,
      message: this.message,
      requestId: requestId ?? this.requestId,
      details: this.details,
    });
  }

  static fromEnvelope(envelope: ApiErrorEnvelope, statusCode?: number): OpenGamesError {
    return new OpenGamesError(envelope.error.code, envelope.error.message, {
      statusCode,
      requestId: envelope.error.requestId,
      details: envelope.error.details,
    });
  }
}
