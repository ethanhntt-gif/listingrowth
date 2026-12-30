alter table public.projects
  add column if not exists deleted boolean not null default false;

-- Deleted projects disappear from both client and admin queries. Their listings
-- remain stored but are hidden through the same project visibility check.
drop policy if exists "Clients can read their projects and admins can read all" on public.projects;
create policy "Clients can read active projects and admins can read all active projects"
on public.projects for select to authenticated
using (
  not deleted
  and (user_id = (select auth.uid()) or (select public.is_admin()))
);

drop policy if exists "Clients can read listings in their projects and admins can read all" on public.listings;
create policy "Clients can read listings in active projects and admins can read all active listings"
on public.listings for select to authenticated
using (
  exists (
    select 1 from public.projects p
    where p.id = listings.project_id
      and not p.deleted
      and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  )
);

drop policy if exists "Clients can choose listings for own projects" on public.listings;
drop policy if exists "Clients can choose listings for active own projects" on public.listings;
create policy "Clients can choose listings for active own projects"
on public.listings for insert to authenticated
with check (
  not (select public.is_admin())
  and exists (
    select 1 from public.projects p
    where p.id = listings.project_id
      and p.user_id = (select auth.uid())
      and not p.deleted
  )
);

drop policy if exists "Clients can delete their projects and admins can delete all" on public.projects;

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
    where p.id = new.project_id and p.user_id = (select auth.uid()) and not p.deleted
  ) then
    raise exception 'Active project access required' using errcode = '42501';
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
  new.status := 'in_progress'::public.listing_status;
  new.published_url := null;
  new.submitted_at := null;
  new.published_at := null;
  new.notes := '';
  return new;
end;
$$;
