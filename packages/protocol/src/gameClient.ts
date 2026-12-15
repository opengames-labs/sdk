import { z } from "zod";
import { gameIdSchema, gamePermissionIdSchema } from "./catalog.js";

/**
 * Game client window: messages a game posts to the app window (`window.parent`).
 */
export const GAME_CLIENT_WAKE_TYPE = "ogl:game:client:wake" as const;

/**
 * Sent by the game client once it has loaded, to tell the listener in the app that it is up.
 * Strict: unknown keys are rejected so nothing else can ride along with a valid message.
 */
export const wakeSignalSchema = z.strictObject({
  type: z.literal(GAME_CLIENT_WAKE_TYPE),
  game_id: gameIdSchema,
  protocolVersion: z.literal(1),
});

export type WakeSignal = z.infer<typeof wakeSignalSchema>;

/**
 * App window: messages the app posts to the game client window (`iframe.contentWindow`).
 */
export const USER_IDENTIFY_TYPE = "ogl:user:identify" as const;

export const userThemeSchema = z.enum(["light", "dark"]);

export type UserTheme = z.infer<typeof userThemeSchema>;

export const userLocaleSchema = z
  .string()
  .max(35)
  .regex(
    /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/,
    "Must be a BCP 47 language tag such as en or de-AT",
  );

/**
 * Sent by the app in answer to the wake signal, with a `MessagePort` for all further messages.
 * It both identifies the user and authorizes them: `game_permissions` lists the game's editable
 * permissions this user has been granted. Strict, like the wake signal.
 */
export const userIdentifySchema = z.strictObject({
  type: z.literal(USER_IDENTIFY_TYPE),
  protocolVersion: z.literal(1),
  username: z.string().min(1).max(100),
  iconSrc: z
    .url({ protocol: /^https?$/ })
    .max(2048)
    .describe("Absolute URL of the user's avatar image, served by the app."),
  locale: userLocaleSchema.describe(
    "BCP 47 tag of the language the user has the app set to.",
  ),
  theme: userThemeSchema.describe("Color theme the user sees in the app."),
  game_permissions: z
    .array(gamePermissionIdSchema)
    .max(64)
    .describe(
      "Ids from the game's editablePermissions granted to this user; empty when none.",
    ),
});

export type UserIdentify = z.infer<typeof userIdentifySchema>;
