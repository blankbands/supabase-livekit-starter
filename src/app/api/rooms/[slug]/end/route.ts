import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Ends a room. The `end_room` Postgres function itself verifies the caller is the host. */
export async function POST(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { error } = await supabase.rpc("end_room", { target_slug: slug });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }

  return NextResponse.json({ ended: true });
}
