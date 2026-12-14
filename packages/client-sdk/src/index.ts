import {
  PROTOCOL_VERSION,
  type ProtocolVersion,
} from "@opengames-labs/protocol";

export const CLIENT_SDK_PROTOCOL_VERSION: ProtocolVersion = PROTOCOL_VERSION;

/**
 * Initializes the game client and performs the handshake with the host app.
 *
 * Sends a wake signal to the embedding window and waits for the host to
 * respond with a user identification message.
 *
 * @param schema - The game's catalog schema; its `id` is sent with the wake signal.
 * @returns A promise resolving to the identified user, their granted game
 * permissions, and a dedicated `MessagePort` for further communication.
 * The promise rejects if the identification message is received without a
 * `MessagePort`.
 */
export {
  type GameContext,
  initializeGameContext,
} from "./clientGameContext.js";
