"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MemberRole } from "@/types/database";

export interface RoomListItem {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  created_at: string;
  room_members: { role: MemberRole }[];
}

export function RoomList({ rooms }: { rooms: RoomListItem[] }) {
  const router = useRouter();
  const [endingSlug, setEndingSlug] = useState<string | null>(null);

  async function handleEndRoom(slug: string) {
    setEndingSlug(slug);
    await fetch(`/api/rooms/${slug}/end`, { method: "POST" });
    setEndingSlug(null);
    router.refresh();
  }

  if (rooms.length === 0) {
    return <p className="text-gray-600">You haven&apos;t joined any rooms yet.</p>;
  }

  return (
    <ul className="flex flex-col divide-y rounded border">
      {rooms.map((room) => {
        const role = room.room_members[0]?.role ?? "guest";
        return (
          <li key={room.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium">{room.name}</p>
              <p className="text-sm text-gray-500">
                /{room.slug} · {role} · {room.is_active ? "active" : "ended"}
              </p>
            </div>
            <div className="flex gap-2">
              {room.is_active && (
                <Link href={`/room/${room.slug}`} className="rounded bg-black px-3 py-1.5 text-sm text-white">
                  Join
                </Link>
              )}
              {role === "host" && room.is_active && (
                <button
                  onClick={() => handleEndRoom(room.slug)}
                  disabled={endingSlug === room.slug}
                  className="rounded border px-3 py-1.5 text-sm disabled:opacity-50"
                >
                  {endingSlug === room.slug ? "Ending…" : "End room"}
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
