-- 1. Drop the dead admin_token secret (superseded by Supabase Auth ownership checks,
--    but still stored and still readable by anyone with the anon key).
alter table events drop column admin_token;

-- 2. events was fully enumerable: `using (true)` on select lets anyone dump every
--    event row via PostgREST, regardless of slug. Guest-facing pages (upload/[slug],
--    the wall) only ever need a handful of public columns for one known slug, so they
--    move to a SECURITY DEFINER RPC instead of direct table access. Direct table
--    select is now owner-scoped and authenticated-only; admin/[slug] already reads
--    through the service-role client server-side, so it's unaffected.
drop policy "anon can read events" on events;

create policy "owners can read their events" on events
for select
to authenticated
using (auth.uid() = owner_id);

create or replace function public.get_event_public(p_slug text)
returns table (id uuid, name text, status text, collage_url text)
language sql
security definer
set search_path = public
stable
as $$
  select id, name, status, collage_url
  from events
  where slug = p_slug;
$$;

grant execute on function public.get_event_public(text) to anon, authenticated;

-- Note: photos.select stays `using (true)`. Supabase Realtime enforces RLS on the
-- subscribing role, so the wall's anon-key live subscription needs anon SELECT on
-- photos to receive INSERT broadcasts at all — tightening it would silently break
-- the live wall. storage_path is a random UUID in an already-public bucket, so the
-- exposure is low; event rows (names, owner_id) were the actual sensitive surface.

-- 3. Guest photo uploads went through the app's own status/cap checks, but nothing
--    stopped a direct PostgREST insert bypassing them entirely (closed event, wrong
--    event_id, no cap). Validate the target event is open at the database level.
drop policy "anon can insert photos" on photos;

create policy "anon can insert photos into open events" on photos
for insert
to anon, authenticated
with check (
  exists (
    select 1 from events
    where events.id = photos.event_id
    and events.status = 'open'
  )
);

-- 4. Storage bucket accepted arbitrary files at arbitrary size via direct upload,
--    bypassing the app's (nonexistent) client-side checks entirely. Cap it server-side.
update storage.buckets
set file_size_limit = 15728640, -- 15 MB
    allowed_mime_types = array['image/jpeg', 'image/png']
where id = 'photos';
