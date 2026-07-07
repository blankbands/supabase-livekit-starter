"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { slugify } from "@/lib/slugify";
import { createClient } from "@/lib/supabase/client";

export function CreateRoomForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 7)}`;
    const { data, error } = await supabase.rpc("create_room", { room_name: name, room_slug: slug });

    setLoading(false);

    if (error || !data) {
      setError(error?.message ?? "Could not create room.");
      return;
    }

    setName("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-2">
      <div className="flex gap-2">
        <input
          placeholder="Room name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="flex-1 rounded border px-3 py-2"
        />
        <button type="submit" disabled={loading} className="rounded bg-black px-4 py-2 text-white disabled:opacity-50">
          Create
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
