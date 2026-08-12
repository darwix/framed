alter table events
  add column owner_id uuid references auth.users(id) on delete cascade;

create index events_owner_id_idx on events(owner_id);
