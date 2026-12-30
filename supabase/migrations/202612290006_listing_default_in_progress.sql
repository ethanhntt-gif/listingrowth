-- New directory assignments start in progress. Managers can move them to one
-- of the three managed states: pending, published, or rejected.
alter table public.listings alter column status set default 'in_progress'::public.listing_status;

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
  new.status := 'in_progress'::public.listing_status;
  new.published_url := null;
  new.submitted_at := null;
  new.published_at := null;
  new.notes := '';
  return new;
end;
$$;
