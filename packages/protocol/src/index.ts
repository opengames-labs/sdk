import { z } from "zod";

export const PROTOCOL_VERSION = 1 as const;
export const SDK_API_MAJOR = 1 as const;

export const protocolVersionSchema = z.literal(PROTOCOL_VERSION);

export type ProtocolVersion = z.infer<typeof protocolVersionSchema>;

export {
  CATALOG_JSON_SCHEMA_URL,
  CATALOG_SCHEMA_VERSION,
  CATALOG_VERSION_PATTERN,
  type Catalog,
  type CatalogVersion,
  catalogGameSchema,
  catalogJsonSchema,
  catalogSchema,
  catalogVersionSchema,
  catalogVersionStringSchema,
  compareCatalogVersions,
  type EditablePermission,
  editablePermissionSchema,
  type GamePermissionId,
  type GameSchema,
  gameIdSchema,
  gamePermissionIdSchema,
} from "./catalog.js";

export {
  type ApiErrorBody,
  type ApiErrorEnvelope,
  apiErrorBodySchema,
  apiErrorEnvelopeSchema,
  type CreateErrorEnvelopeInput,
  createErrorEnvelope,
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  type ErrorCode,
  type ErrorDetails,
  errorCodeSchema,
  errorDetailsSchema,
  OpenGamesError,
  type OpenGamesErrorOptions,
} from "./error.js";

export {
  GAME_CLIENT_WAKE_TYPE,
  USER_IDENTIFY_TYPE,
  type UserIdentify,
  type UserTheme,
  userIdentifySchema,
  userLocaleSchema,
  userThemeSchema,
  type WakeSignal,
  wakeSignalSchema,
} from "./gameClient.js";

export {
  type HealthResponse,
  healthResponseSchema,
  type ReadinessCheckStatus,
  type ReadinessResponse,
  readinessCheckStatusSchema,
  readinessResponseSchema,
} from "./health.js";

export {
  type MatchResultRequest,
  type MatchResultResponse,
  type MatchSnapshotRequest,
  type MatchSnapshotResponse,
  matchResultRequestSchema,
  matchResultResponseSchema,
  matchSnapshotRequestSchema,
  matchSnapshotResponseSchema,
  type RuntimeGameEntry,
  type RuntimeGamesResponse,
  runtimeGameEntrySchema,
  runtimeGamesResponseSchema,
  type Sha256Digest,
  type SingleplayerSavePutRequest,
  type SingleplayerSavePutResponse,
  type SingleplayerSaveResponse,
  sha256Schema,
  singleplayerSavePutRequestSchema,
  singleplayerSavePutResponseSchema,
  singleplayerSaveResponseSchema,
} from "./runtime-api.js";
