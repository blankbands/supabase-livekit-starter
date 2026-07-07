# supabase-livekit-starter

[![CI](https://github.com/blankbands/supabase-livekit-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/blankbands/supabase-livekit-starter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

Production-ready Next.js starter wiring [Supabase](https://supabase.com) auth
to [LiveKit](https://livekit.io) video rooms — server-side token minting,
RLS-gated room access, and webhook event logging.

## Features

- **Email/password auth** via Supabase (login + signup pages).
- **RLS-gated rooms** — `rooms` and `room_members` tables where a user can
  only see rooms they belong to; only the host can end a room.
- **Server-side token minting** (`POST /api/token`) — validates the
  session, checks membership, then mints a scoped LiveKit access token.
  `LIVEKIT_API_SECRET` never reaches the browser.
- **Webhook event logging** (`POST /api/livekit/webhook`) — verifies the
  LiveKit webhook signature, then logs room/participant lifecycle events
  via the Supabase service-role key.
- **Full room UI** — video grid, participant presence, mute/camera
  toggles, and leave via `@livekit/components-react`'s `VideoConference`;
  hosts get an "End room" action.
- **Lobby** — list your rooms, create a new one, or join by slug.
- SQL migrations for the full schema + RLS policies, runnable with the
  Supabase CLI.

**Explicitly out of scope**, to keep this a clean generic starter: multi-tenancy, attendance/duration tracking, scheduling, payments, and any role beyond `host`/`guest`.

## Quick start

1. **Create a Supabase project** and run the migration:

   ```bash
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

   (or paste `supabase/migrations/0001_init.sql` into the SQL editor).

2. **Get a LiveKit server.** Either [LiveKit Cloud](https://cloud.livekit.io)
   (fastest to start), or self-host with the companion
   [`livekit-caddy-deploy`](https://github.com/blankbands/livekit-caddy-deploy)
   repo.

3. **Copy the env file and fill it in:**

   ```bash
   cp .env.example .env.local
   ```

4. **Install and run:**

   ```bash
   npm install
   npm run dev
   ```

5. Sign up, create a room from the lobby, open it in a second
   browser/incognito window signed in as a different user, and join by
   slug.

6. **Wire up the webhook** (optional but recommended): in your LiveKit
   project settings, point webhooks at
   `https://your-deployment.example.com/api/livekit/webhook`.

## Configuration

| Variable                        | Description                                                        |
| -------------------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`       | Your Supabase project URL                                            |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | Supabase anon/public key — safe for the browser, RLS enforces access |
| `SUPABASE_SERVICE_ROLE_KEY`      | Server-only, bypasses RLS — used only by the webhook route            |
| `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | LiveKit credentials used to mint tokens and verify webhooks    |
| `NEXT_PUBLIC_LIVEKIT_URL`        | Your LiveKit server's WebSocket URL (`wss://...`)                     |

## The RLS model

- `rooms`: a user can `SELECT` a room only if they have a matching row in
  `room_members` (checked via a `SECURITY DEFINER` helper function,
  `is_room_member()`, to avoid recursive RLS evaluation on
  `room_members`).
- `room_members`: same membership check — you can see the membership rows
  for rooms you belong to (so the lobby can show "you're the host" vs.
  "you're a guest").
- **No direct INSERT/UPDATE/DELETE policies** exist on either table.
  Creating a room, joining a room, and ending a room all go through
  `SECURITY DEFINER` Postgres functions (`create_room`, `join_room`,
  `end_room`) that perform their own authorization check and then write
  with the function owner's privileges. This makes "create a room and add
  its creator as host" an atomic operation instead of two RLS-guarded
  client-side inserts that could race or partially fail.
- `room_events` has RLS enabled with **no policies at all** — only the
  service-role key (used exclusively by the webhook route) can read or
  write it.

## Token flow

```
 Client                         Next.js (server)                LiveKit
   │                                    │                            │
   │  POST /api/token { slug }          │                            │
   ├───────────────────────────────────>│                            │
   │                                    │  validate session (cookie) │
   │                                    │  check room_members RLS    │
   │                                    │  mint scoped AccessToken   │
   │                                    │  (LIVEKIT_API_SECRET,      │
   │                                    │   never sent to client)    │
   │  { token, url }                    │                            │
   │<───────────────────────────────────┤                            │
   │                                    │                            │
   │  connect(url, token) ─────────────────────────────────────────>│
   │  <──────────────────── media/data ────────────────────────────>│
```

## Usage examples

Creating a room (client-side, via the `create_room` RPC — see
`src/components/CreateRoomForm.tsx`):

```ts
const { data, error } = await supabase.rpc("create_room", {
  room_name: "Weekly standup",
  room_slug: "weekly-standup-x7k2p",
});
```

Minting a token server-side (see `src/lib/livekit/token.ts`):

```ts
const token = await mintRoomToken({
  roomName: room.slug,
  identity: user.id,
  name: user.email,
  canPublish: true,
  canSubscribe: true,
});
```

## FAQ / Troubleshooting

**I get "Room not found" when I know the room exists.**
That response is also what you get if you're not a member of the room —
RLS makes membership and non-existence indistinguishable by design, so a
user can't probe for room slugs they don't have access to.

**The video connects but nothing else works.**
Check that `NEXT_PUBLIC_LIVEKIT_URL` matches the server that minted your
token's `LIVEKIT_API_KEY`/`LIVEKIT_API_SECRET` — a mismatched key pair
fails the connection with an auth error you'll see in the browser console.

**Can I self-host LiveKit instead of using LiveKit Cloud?**
Yes — see [`livekit-caddy-deploy`](https://github.com/blankbands/livekit-caddy-deploy),
a companion repo that sets up a self-hosted LiveKit + Caddy stack on a
plain Ubuntu VPS.

**Why a `SECURITY DEFINER` function instead of RLS INSERT policies for joining a room?**
Joining a room needs to check "does this room exist and is it active"
*and* insert a membership row as one atomic step. Expressing that safely
as a client-side insert guarded by an RLS `WITH CHECK` policy is possible
but awkward (you'd need the policy itself to look up the room's
`is_active` state); a small function is simpler to read and audit.

## License

[MIT](./LICENSE)
