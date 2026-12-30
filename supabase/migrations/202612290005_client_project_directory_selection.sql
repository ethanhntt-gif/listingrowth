-- Give clients a safe, read-only catalog projection for project setup.
create or replace view public.client_directory_catalog as
select id, name, website_url, submission_url, domain_rating, category, pricing_type, price
from public.directories;
grant select on public.client_directory_catalog to authenticated;

-- Clients can choose catalog directories for their own projects during setup.
drop policy if exists "Clients can choose listings for own projects" on public.listings;
create policy "Clients can choose listings for own projects"
on public.listings for insert to authenticated
with check (
  not (select public.is_admin())
  and exists (
    select 1 from public.projects p
    where p.id = listings.project_id and p.user_id = (select auth.uid())
  )
);

-- Never trust client-provided listing snapshots or status. Derive these values
-- from the catalog and keep new client-selected listings pending.
create or replace function public.prepare_client_selected_listing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  directory_row record;
begin
  if (select public.is_admin()) then
    return new;
  end if;

  if not exists (
    select 1 from public.projects p
    where p.id = new.project_id and p.user_id = (select auth.uid())
  ) then
    raise exception 'Project access required' using errcode = '42501';
  end if;

  select d.name, d.website_url, d.submission_url
  into directory_row
  from public.directories d
  where d.id = new.directory_id;

  if not found then
    raise exception 'Directory not found' using errcode = 'P0002';
  end if;

  new.directory_name := directory_row.name;
  new.directory_url := directory_row.website_url;
  new.submission_url := directory_row.submission_url;
  new.status := 'pending'::public.listing_status;
  new.published_url := null;
  new.submitted_at := null;
  new.published_at := null;
  new.notes := '';
  return new;
end;
$$;

drop trigger if exists listings_prepare_client_selection on public.listings;
create trigger listings_prepare_client_selection
before insert on public.listings
for each row execute function public.prepare_client_selected_listing();
