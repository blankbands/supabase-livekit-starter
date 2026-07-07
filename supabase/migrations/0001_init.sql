-- Core schema for the Supabase + LiveKit starter: rooms, membership, and a
-- log of LiveKit webhook events. Deliberately generic (no education/school-
-- specific naming) so it fits any "authenticated video rooms" use case.

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_by uuid not null references auth.users (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.room_members (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('host', 'guest')),
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.room_events (
  id bigint generated always as identity primary key,
  event_type text not null,
  room_slug text not null,
  participant_identity text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.room_events enable row level security;

-- Security-definer helper so the `rooms`/`room_members` SELECT policies
-- below can check membership without recursively re-invoking RLS on
-- `room_members` from inside its own policy.
create or replace function public.is_room_member(target_room_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.room_members
    where room_id = target_room_id and user_id = auth.uid()
  );
$$;

grant execute on function public.is_room_member(uuid) to authenticated;

create policy "Members can view their rooms"
  on public.rooms for select
  to authenticated
  using (public.is_room_member(id));

create policy "Members can view membership rows for their rooms"
  on public.room_members for select
  to authenticated
  using (public.is_room_member(room_id));

-- No direct INSERT/UPDATE/DELETE policies are defined for `rooms` or
-- `room_members` — all writes go through the SECURITY DEFINER functions
-- below, which run with the function owner's privileges (and therefore
-- bypass RLS) after performing their own authorization check. This keeps
-- "create room" and "join room" as atomic, race-free operations instead of
-- needing multi-step client-side inserts guarded by RLS policies.

create or replace function public.create_room(room_name text, room_slug text)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  new_room public.rooms;
begin
  insert into public.rooms (name, slug, created_by)
  values (room_name, room_slug, auth.uid())
  returning * into new_room;

  insert into public.room_members (room_id, user_id, role)
  values (new_room.id, auth.uid(), 'host');

  return new_room;
end;
$$;

create or replace function public.join_room(target_slug text)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  target_room public.rooms;
begin
  select * into target_room from public.rooms where slug = target_slug and is_active = true;

  if target_room is null then
    raise exception 'Room not found or inactive';
  end if;

  insert into public.room_members (room_id, user_id, role)
  values (target_room.id, auth.uid(), 'guest')
  on conflict (room_id, user_id) do nothing;

  return target_room;
end;
$$;

create or replace function public.end_room(target_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_is_host boolean;
begin
  select exists (
    select 1
    from public.room_members rm
    join public.rooms r on r.id = rm.room_id
    where r.slug = target_slug and rm.user_id = auth.uid() and rm.role = 'host'
  ) into caller_is_host;

  if not caller_is_host then
    raise exception 'Only the host can end this room';
  end if;

  update public.rooms set is_active = false where slug = target_slug;
end;
$$;

grant execute on function public.create_room(text, text) to authenticated;
grant execute on function public.join_room(text) to authenticated;
grant execute on function public.end_room(text) to authenticated;
