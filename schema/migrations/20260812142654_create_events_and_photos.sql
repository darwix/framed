create table events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  admin_token text not null unique,
  created_at timestamptz not null default now(),
  closes_at timestamptz,
  status text not null default 'open' check (status in ('open', 'closed')),
  photo_count integer not null default 0,
  collage_url text,
  collage_generated_at timestamptz
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  storage_path text not null,
  uploaded_at timestamptz not null default now()
);

create index photos_event_id_idx on photos(event_id);

alter table events enable row level security;
alter table photos enable row level security;

-- anon can read event status/slug (needed for upload/display pages) and read+insert photos
create policy "anon can read events" on events for select using (true);
create policy "anon can read photos" on photos for select using (true);
create policy "anon can insert photos" on photos for insert with check (true);
-- writes to events (status/collage fields) go through the service-role key only, no anon policy

alter publication supabase_realtime add table photos;
