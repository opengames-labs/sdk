import { describe, expect, it } from "vitest";
import { USER_IDENTIFY_TYPE, userIdentifySchema } from "./gameClient.js";

const message = {
  type: USER_IDENTIFY_TYPE,
  protocolVersion: 1,
  username: "player",
  iconSrc: "https://opengames.example.com/api/v1/avatars?hash=abc&format=png&size=256",
  locale: "en",
  theme: "dark",
  game_permissions: ["startMatch", "modifyMaxLobbySize"],
};

describe("userIdentifySchema", () => {
  it("accepts the message the app sends", () => {
    expect(userIdentifySchema.parse(message)).toEqual(message);
    expect(userIdentifySchema.safeParse({ ...message, game_permissions: [] }).success).toBe(true);
  });

  it("accepts an http avatar URL for local development", () => {
    const iconSrc = "http://localhost:5173/api/v1/avatars?hash=abc";
    expect(userIdentifySchema.safeParse({ ...message, iconSrc }).success).toBe(true);
  });

  it.each(["de", "de-AT", "zh-Hant-TW"])("accepts the locale %s", (locale) => {
    expect(userIdentifySchema.safeParse({ ...message, locale }).success).toBe(true);
  });

  it.each([
    ["another type", { type: "ogl:game:client:wake" }, "type"],
    ["protocol version 2", { protocolVersion: 2 }, "protocolVersion"],
    ["an empty username", { username: "" }, "username"],
    ["a relative avatar URL", { iconSrc: "/api/v1/avatars?hash=abc" }, "iconSrc"],
    ["a javascript: avatar URL", { iconSrc: "javascript:alert(1)" }, "iconSrc"],
    ["a missing locale", { locale: undefined }, "locale"],
    ["a malformed locale", { locale: "en_US" }, "locale"],
    ["a missing theme", { theme: undefined }, "theme"],
    ["an unresolved system theme", { theme: "system" }, "theme"],
    ["a malformed permission", { game_permissions: ["start-match"] }, "game_permissions.0"],
    ["an unknown key", { email: "player@example.com" }, ""],
  ])("rejects %s", (_name, overrides, path) => {
    const result = userIdentifySchema.safeParse({ ...message, ...overrides });
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toContain(path);
  });
});
