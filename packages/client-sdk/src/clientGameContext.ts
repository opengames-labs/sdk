import {
  GAME_CLIENT_WAKE_TYPE,
  type GameSchema,
  USER_IDENTIFY_TYPE,
  type UserIdentify,
  userIdentifySchema,
  type WakeSignal,
} from "@opengames-labs/protocol";

// Entry file for the client window of the game

/** What the app sent in answer to the wake signal. */
export interface GameContext {
  /** The validated identify message: the user and the game permissions they were granted. */
  identity: UserIdentify;
  /** Private channel to the app, for every message after the handshake. */
  port: MessagePort;
}

function sendWakeSignal(game_id: string): void {
  // sends a up signal to the listener on the app
  window.parent.postMessage(
    {
      type: GAME_CLIENT_WAKE_TYPE,
      game_id,
      protocolVersion: 1,
    } satisfies WakeSignal,
    "*",
  );
}

/**
 * Tells the app the game is up and resolves once the app identifies the user.
 * Rejects when the identify message comes without a port to answer on.
 */
export function initializeGameContext(
  schema: GameSchema,
): Promise<GameContext> {
  return new Promise((resolve, reject) => {
    function onMessage(event: MessageEvent) {
      // Only the app embedding the game may identify the user.
      if (event.source !== window.parent) return;
      const identity = userIdentifySchema.safeParse(event.data);
      if (!identity.success) return;
      window.removeEventListener("message", onMessage);

      const port = event.ports[0];
      if (!port) {
        reject(
          new Error(
            `${USER_IDENTIFY_TYPE} message arrived without a MessagePort`,
          ),
        );
        return;
      }
      resolve({ identity: identity.data, port });
    }

    window.addEventListener("message", onMessage);
    sendWakeSignal(schema.id);
  });
}
