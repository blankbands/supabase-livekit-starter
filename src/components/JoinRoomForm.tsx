"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function JoinRoomForm() {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const trimmed = slug.trim();
    const supabase = createClient();
    const { error } = await supabase.rpc("join_room", { target_slug: trimmed });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push(`/room/${trimmed}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-2">
      <div className="flex gap-2">
        <input
          placeholder="Join by slug"
          required
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          className="flex-1 rounded border px-3 py-2"
        />
        <button type="submit" disabled={loading} className="rounded border px-4 py-2 disabled:opacity-50">
          Join
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
