import { GAME_CLIENT_WAKE_TYPE, USER_IDENTIFY_TYPE, userIdentifySchema, } from "@opengames-labs/protocol";
function sendWakeSignal(game_id) {
    // sends a up signal to the listener on the app
    window.parent.postMessage({
        type: GAME_CLIENT_WAKE_TYPE,
        game_id,
        protocolVersion: 1,
    }, "*");
}
/**
 * Tells the app the game is up and resolves once the app identifies the user.
 * Rejects when the identify message comes without a port to answer on.
 */
export function initializeGameContext(schema) {
    return new Promise((resolve, reject) => {
        function onMessage(event) {
            // Only the app embedding the game may identify the user.
            if (event.source !== window.parent)
                return;
            const identity = userIdentifySchema.safeParse(event.data);
            if (!identity.success)
                return;
            window.removeEventListener("message", onMessage);
            const port = event.ports[0];
            if (!port) {
                reject(new Error(`${USER_IDENTIFY_TYPE} message arrived without a MessagePort`));
                return;
            }
            resolve({ identity: identity.data, port });
        }
        window.addEventListener("message", onMessage);
        sendWakeSignal(schema.id);
    });
}
//# sourceMappingURL=clientGameContext.js.map