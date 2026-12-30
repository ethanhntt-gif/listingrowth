-- Adds the optional context field needed by the Add Project form.
alter table public.projects
  add column if not exists additional_info text not null default '';

-- Optional public logo bucket. Projects still work if Storage is not available
-- or this migration has not yet been applied; the app saves the project without a logo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listingrowth-project-logos',
  'listingrowth-project-logos',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']::text[]
)
on conflict (id) do nothing;

create policy "Project logos are publicly viewable"
on storage.objects for select to public
using (bucket_id = 'listingrowth-project-logos');

create policy "Users can upload logos into their own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'listingrowth-project-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can update logos in their own folder"
on storage.objects for update to authenticated
using (
  bucket_id = 'listingrowth-project-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'listingrowth-project-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can remove logos from their own folder"
on storage.objects for delete to authenticated
using (
  bucket_id = 'listingrowth-project-logos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
