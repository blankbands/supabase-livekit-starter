import { redirect } from "next/navigation";
import { CreateRoomForm } from "@/components/CreateRoomForm";
import { JoinRoomForm } from "@/components/JoinRoomForm";
import { RoomList, type RoomListItem } from "@/components/RoomList";
import { SignOutButton } from "@/components/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export default async function LobbyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // RLS already scopes `rooms` to the caller's memberships; the embedded
  // `room_members` filter just narrows each row down to *this* user's role.
  const { data: rooms } = await supabase
    .from("rooms")
    .select("id, name, slug, is_active, created_at, room_members(role)")
    .eq("room_members.user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your rooms</h1>
        <SignOutButton />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row">
        <CreateRoomForm />
        <JoinRoomForm />
      </div>
      <RoomList rooms={(rooms as RoomListItem[] | null) ?? []} />
    </main>
  );
}
