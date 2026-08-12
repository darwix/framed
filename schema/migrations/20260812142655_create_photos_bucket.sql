insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "anon can upload photos"
on storage.objects for insert
with check (bucket_id = 'photos');

create policy "anon can read photos"
on storage.objects for select
using (bucket_id = 'photos');

create policy "service role can delete photos"
on storage.objects for delete
using (bucket_id = 'photos');
