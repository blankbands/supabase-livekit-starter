import { TokenVerifier } from "livekit-server-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { mintRoomToken } from "./token";

const API_KEY = "test-key";
const API_SECRET = "test-secret-at-least-32-characters-long";

beforeEach(() => {
  process.env.LIVEKIT_API_KEY = API_KEY;
  process.env.LIVEKIT_API_SECRET = API_SECRET;
});

describe("mintRoomToken", () => {
  it("mints a JWT with the expected identity, name, and room grant", async () => {
    const jwt = await mintRoomToken({
      roomName: "standup",
      identity: "user-123",
      name: "user@example.com",
      canPublish: true,
      canSubscribe: true,
    });

    const verifier = new TokenVerifier(API_KEY, API_SECRET);
    const claims = await verifier.verify(jwt);

    expect(claims.sub).toBe("user-123");
    expect(claims.name).toBe("user@example.com");
    expect(claims.video?.room).toBe("standup");
    expect(claims.video?.roomJoin).toBe(true);
    expect(claims.video?.canPublish).toBe(true);
    expect(claims.video?.canSubscribe).toBe(true);
  });

  it("respects canPublish/canSubscribe: false for read-only grants", async () => {
    const jwt = await mintRoomToken({
      roomName: "standup",
      identity: "viewer-1",
      name: "viewer@example.com",
      canPublish: false,
      canSubscribe: true,
    });

    const verifier = new TokenVerifier(API_KEY, API_SECRET);
    const claims = await verifier.verify(jwt);

    expect(claims.video?.canPublish).toBe(false);
    expect(claims.video?.canSubscribe).toBe(true);
  });
});
