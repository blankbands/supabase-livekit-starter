import { NextResponse } from "next/server";
import { WebhookReceiver } from "livekit-server-sdk";
import { toRoomEventInsert } from "@/lib/livekit/webhook-event";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

const receiver = new WebhookReceiver(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!);

/**
 * Receives LiveKit room/participant/track lifecycle events. The signature
 * check (`receiver.receive`) is what makes this endpoint trustworthy —
 * without it, anyone could POST fabricated events. Uses the service-role
 * Supabase client since this request has no user session to authenticate as.
 */
export async function POST(request: Request) {
  const body = await request.text();
  const authHeader = request.headers.get("Authorization");

  if (!authHeader) {
    return NextResponse.json({ error: "Missing Authorization header." }, { status: 401 });
  }

  let event;
  try {
    event = await receiver.receive(body, authHeader);
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const supabase = createServiceRoleClient();
  const { error } = await supabase.from("room_events").insert(toRoomEventInsert(event));

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
