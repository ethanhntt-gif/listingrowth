drop policy if exists "Clients can read credentials for own active project listings" on public.listing_admin_credentials;
create policy "Clients can read credentials for own active project listings"
on public.listing_admin_credentials for select to authenticated
using (
  exists (
    select 1
    from public.listings l
    join public.projects p on p.id = l.project_id
    where l.id = listing_admin_credentials.listing_id
      and p.user_id = (select auth.uid())
      and not p.deleted
  )
);
