"use client";

import "@livekit/components-styles";
import { LiveKitRoom, VideoConference, formatChatMessageLinks } from "@livekit/components-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export interface VideoRoomClientProps {
  slug: string;
  roomName: string;
  isHost: boolean;
  isActive: boolean;
}

export function VideoRoomClient({ slug, roomName, isHost, isActive }: VideoRoomClientProps) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    if (!isActive) return;
    let cancelled = false;

    fetch("/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Could not join room.");
        }
        return res.json();
      })
      .then((data: { token: string; url: string }) => {
        if (cancelled) return;
        setToken(data.token);
        setServerUrl(data.url);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, isActive]);

  async function handleEndRoom() {
    setEnding(true);
    await fetch(`/api/rooms/${slug}/end`, { method: "POST" });
    router.push("/lobby");
  }

  if (!isActive) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <p>This room has ended.</p>
        <a href="/lobby" className="underline">
          Back to lobby
        </a>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
        <p className="text-red-600">{error}</p>
        <a href="/lobby" className="underline">
          Back to lobby
        </a>
      </main>
    );
  }

  if (!token || !serverUrl) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Connecting to {roomName}…</p>
      </main>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between border-b p-3">
        <h1 className="font-medium">{roomName}</h1>
        {isHost && (
          <button
            onClick={handleEndRoom}
            disabled={ending}
            className="rounded border px-3 py-1.5 text-sm disabled:opacity-50"
          >
            {ending ? "Ending…" : "End room"}
          </button>
        )}
      </header>
      <div className="flex-1">
        <LiveKitRoom
          token={token}
          serverUrl={serverUrl}
          connect
          data-lk-theme="default"
          onDisconnected={() => router.push("/lobby")}
          className="h-full"
        >
          <VideoConference chatMessageFormatter={formatChatMessageLinks} />
        </LiveKitRoom>
      </div>
    </div>
  );
}
