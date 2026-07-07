import { NextResponse } from "next/server";
import { mintRoomToken } from "@/lib/livekit/token";
import { createClient } from "@/lib/supabase/server";

/**
 * Mints a scoped LiveKit token for the current user, after confirming (via
 * their own session + `room_members` row) that they're allowed into this
 * room. `LIVEKIT_API_SECRET` never leaves the server.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const slug = body?.slug;

  if (!slug || typeof slug !== "string") {
    return NextResponse.json({ error: "A room slug is required." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  // RLS scopes this to rooms the user is a member of, so a non-member gets
  // the same "not found" response as a genuinely missing room.
  const { data: room, error: roomError } = await supabase
    .from("rooms")
    .select("id, slug, is_active")
    .eq("slug", slug)
    .single();

  if (roomError || !room) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  if (!room.is_active) {
    return NextResponse.json({ error: "This room has ended." }, { status: 410 });
  }

  const { data: membership } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", room.id)
    .eq("user_id", user.id)
    .single();

  if (!membership) {
    return NextResponse.json({ error: "You are not a member of this room." }, { status: 403 });
  }

  const token = await mintRoomToken({
    roomName: room.slug,
    identity: user.id,
    name: user.email ?? user.id,
    canPublish: true,
    canSubscribe: true,
  });

  return NextResponse.json({ token, url: process.env.NEXT_PUBLIC_LIVEKIT_URL });
}
