import { notFound, redirect } from "next/navigation";
import { VideoRoomClient } from "@/components/VideoRoomClient";
import { createClient } from "@/lib/supabase/server";

export default async function RoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: room } = await supabase
    .from("rooms")
    .select("id, name, slug, is_active")
    .eq("slug", slug)
    .single();
  if (!room) notFound();

  const { data: membership } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", room.id)
    .eq("user_id", user.id)
    .single();
  if (!membership) redirect("/lobby");

  return (
    <VideoRoomClient
      slug={room.slug}
      roomName={room.name}
      isHost={membership.role === "host"}
      isActive={room.is_active}
    />
  );
}
