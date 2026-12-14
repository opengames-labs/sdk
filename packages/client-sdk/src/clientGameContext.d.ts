import { type GameSchema, type UserIdentify } from "@opengames-labs/protocol";
/** What the app sent in answer to the wake signal. */
export interface GameContext {
    /** The validated identify message: the user and the game permissions they were granted. */
    identity: UserIdentify;
    /** Private channel to the app, for every message after the handshake. */
    port: MessagePort;
}
/**
 * Tells the app the game is up and resolves once the app identifies the user.
 * Rejects when the identify message comes without a port to answer on.
 */
export declare function initializeGameContext(schema: GameSchema): Promise<GameContext>;
//# sourceMappingURL=clientGameContext.d.ts.map