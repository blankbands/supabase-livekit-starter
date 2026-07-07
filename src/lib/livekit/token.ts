import "server-only";
import { AccessToken } from "livekit-server-sdk";

export interface MintRoomTokenOptions {
  roomName: string;
  identity: string;
  name: string;
  canPublish: boolean;
  canSubscribe: boolean;
}

/** Mints a scoped LiveKit access token server-side. The API secret never reaches the client. */
export async function mintRoomToken(options: MintRoomTokenOptions): Promise<string> {
  const token = new AccessToken(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!, {
    identity: options.identity,
    name: options.name,
  });

  token.addGrant({
    room: options.roomName,
    roomJoin: true,
    canPublish: options.canPublish,
    canSubscribe: options.canSubscribe,
  });

  return token.toJwt();
}
