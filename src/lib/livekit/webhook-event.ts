import type { WebhookEvent } from "livekit-server-sdk";
import type { Database } from "@/types/database";

type RoomEventInsert = Database["public"]["Tables"]["room_events"]["Insert"];

/** Maps a verified LiveKit webhook event to a `room_events` row. Pulled out for unit testing. */
export function toRoomEventInsert(event: WebhookEvent): RoomEventInsert {
  return {
    event_type: event.event,
    room_slug: event.room?.name ?? "unknown",
    participant_identity: event.participant?.identity ?? null,
    payload: event as unknown as Record<string, unknown>,
  };
}
