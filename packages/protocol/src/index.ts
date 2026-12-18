import { z } from "zod";

export const PROTOCOL_VERSION = 1 as const;
export const SDK_API_MAJOR = 1 as const;

export const protocolVersionSchema = z.literal(PROTOCOL_VERSION);

export type ProtocolVersion = z.infer<typeof protocolVersionSchema>;

export {
  CATALOG_VERSION,
  type Catalog,
  type CatalogGame,
  type CatalogPackage,
  type CatalogRelease,
  catalogGameSchema,
  catalogPackageSchema,
  catalogReleaseSchema,
  catalogSchema,
  GAME_ID_PATTERN,
  type GameId,
  gameIdSchema,
  type HttpsUrl,
  httpsUrlSchema,
  SEMVER_PATTERN,
  type Semver,
  semverSchema,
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
  type HealthResponse,
  healthResponseSchema,
  type ReadinessCheckStatus,
  type ReadinessResponse,
  readinessCheckStatusSchema,
  readinessResponseSchema,
} from "./health.js";

export {
  embeddedSettingsSchema,
  GAME_CAPABILITIES,
  GAME_MODES,
  GAME_RENDERERS,
  type GameCapability,
  type GameManifest,
  type GameMode,
  type GamePlayers,
  type GameRenderer,
  gameCapabilitySchema,
  gameManifestSchema,
  gameModeSchema,
  gamePlayersSchema,
  gameRendererSchema,
  HOSTING_PROFILES,
  type HostingProfile,
  hostingProfileSchema,
  MANIFEST_VERSION,
  type ManifestClient,
  type ManifestServer,
  manifestClientSchema,
  manifestServerSchema,
} from "./manifest.js";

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
