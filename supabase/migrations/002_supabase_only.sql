-- Photo and video storage plus live updates. Uses Supabase's own storage tables.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('media','media',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']) on conflict (id) do nothing;
create policy "staff upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.has_role(array['admin','editor']));
create policy "staff change media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.has_role(array['admin','editor']));
create policy "staff delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.has_role(array['admin','editor']));
alter publication supabase_realtime add table public.events, public.status_board;
