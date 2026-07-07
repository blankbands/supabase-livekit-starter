import { describe, expect, it } from "vitest";
import type { WebhookEvent } from "livekit-server-sdk";
import { toRoomEventInsert } from "./webhook-event";

function makeEvent(overrides: Partial<WebhookEvent> = {}): WebhookEvent {
  return {
    event: "room_started",
    room: { name: "standup" },
    ...overrides,
  } as WebhookEvent;
}

describe("toRoomEventInsert", () => {
  it("maps a room-level event without a participant", () => {
    const row = toRoomEventInsert(makeEvent());

    expect(row.event_type).toBe("room_started");
    expect(row.room_slug).toBe("standup");
    expect(row.participant_identity).toBeNull();
  });

  it("includes the participant identity when present", () => {
    const row = toRoomEventInsert(
      makeEvent({
        event: "participant_joined",
        participant: { identity: "user-123" },
      } as Partial<WebhookEvent>),
    );

    expect(row.event_type).toBe("participant_joined");
    expect(row.participant_identity).toBe("user-123");
  });

  it("falls back to 'unknown' when the room name is missing", () => {
    const row = toRoomEventInsert(makeEvent({ room: undefined }));

    expect(row.room_slug).toBe("unknown");
  });

  it("preserves the full event as the JSONB payload", () => {
    const event = makeEvent();
    const row = toRoomEventInsert(event);

    expect(row.payload).toMatchObject({ event: "room_started" });
  });
});
