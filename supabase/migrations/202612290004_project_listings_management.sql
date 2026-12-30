-- Connect listings to the directory catalog while preserving historical rows.
alter table public.listings
  add column if not exists directory_id uuid references public.directories (id) on delete restrict;

-- Backfill against existing catalog records by name and, when available, website.
with matches as (
  select l.id as listing_id, d.id as directory_id,
    row_number() over (
      partition by l.project_id, d.id
      order by (lower(coalesce(l.directory_url, '')) = lower(d.website_url)) desc, l.created_at, l.id
    ) as duplicate_rank
  from public.listings l
  join lateral (
    select candidate.id, candidate.website_url
    from public.directories candidate
    where lower(btrim(candidate.name)) = lower(btrim(l.directory_name))
      and (l.directory_url is null or lower(candidate.website_url) = lower(l.directory_url))
    order by (l.directory_url is not null and lower(candidate.website_url) = lower(l.directory_url)) desc,
      candidate.created_at, candidate.id
    limit 1
  ) d on true
  where l.directory_id is null
)
update public.listings l
set directory_id = matches.directory_id
from matches
where l.id = matches.listing_id and matches.duplicate_rank = 1;

-- Create catalog entries for historical listings that have a usable website URL
-- but no matching catalog row yet. This does not rewrite listing snapshot fields.
insert into public.directories (name, website_url, submission_url, pricing_type, notes)
select distinct on (lower(btrim(l.directory_name)), lower(l.directory_url))
  btrim(l.directory_name), l.directory_url, nullif(btrim(l.submission_url), ''), 'free',
  'Imported from historical listing during directory catalog migration.'
from public.listings l
where l.directory_id is null
  and nullif(btrim(l.directory_url), '') is not null
  and not exists (
    select 1 from public.directories d
    where lower(btrim(d.name)) = lower(btrim(l.directory_name))
      and lower(d.website_url) = lower(l.directory_url)
  )
order by lower(btrim(l.directory_name)), lower(l.directory_url), l.created_at, l.id;

-- Link the rows imported above, assigning at most one listing per directory
-- within a project. Ambiguous legacy duplicates remain as historical snapshots.
with matches as (
  select l.id as listing_id, d.id as directory_id,
    row_number() over (partition by l.project_id, d.id order by l.created_at, l.id) as duplicate_rank
  from public.listings l
  join public.directories d
    on lower(btrim(d.name)) = lower(btrim(l.directory_name))
   and lower(d.website_url) = lower(l.directory_url)
  where l.directory_id is null and nullif(btrim(l.directory_url), '') is not null
)
update public.listings l
set directory_id = matches.directory_id
from matches
where l.id = matches.listing_id and matches.duplicate_rank = 1;

create unique index if not exists listings_project_directory_unique
  on public.listings (project_id, directory_id);
create index if not exists listings_directory_id_idx on public.listings (directory_id);
alter table public.listings drop constraint if exists listings_project_id_directory_name_key;

comment on column public.listings.directory_id is
  'Directory catalog reference. Historical rows without a reliable catalog match may remain null; new rows require a value and linked values cannot be cleared.';

-- Clients retain read access to listings in their own projects, but all writes
-- are reserved for admins. This replaces the initial MVP client write policies.
drop policy if exists "Clients can add listings to their projects and admins can add all" on public.listings;
drop policy if exists "Clients can update listings in their projects and admins can update all" on public.listings;
drop policy if exists "Clients can delete listings in their projects and admins can delete all" on public.listings;

drop policy if exists "Admins can create listings" on public.listings;
create policy "Admins can create listings"
on public.listings for insert to authenticated
with check ((select public.is_admin()));

drop policy if exists "Admins can update listings" on public.listings;
create policy "Admins can update listings"
on public.listings for update to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins can delete listings" on public.listings;
create policy "Admins can delete listings"
on public.listings for delete to authenticated
using ((select public.is_admin()));

-- Keep internal notes out of the client-readable listings table. PostgreSQL
-- grants column access by database role, not by a user's profile role, so a
-- separate admin-only table is needed for true client isolation.
create table if not exists public.listing_admin_notes (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.listing_admin_notes (listing_id, notes)
select id, notes from public.listings where nullif(notes, '') is not null
on conflict (listing_id) do update set notes = excluded.notes;

update public.listings set notes = '' where notes <> '';

-- Preserve unmatched legacy rows while requiring a directory for new records.
create or replace function public.require_listing_directory()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.directory_id is null then
    raise exception 'A directory is required for new listings' using errcode = '23502';
  end if;
  if tg_op = 'UPDATE' and old.directory_id is not null and new.directory_id is null then
    raise exception 'A listing directory cannot be cleared' using errcode = '23502';
  end if;
  return new;
end;
$$;

drop trigger if exists listings_require_directory_insert on public.listings;
create trigger listings_require_directory_insert before insert on public.listings
for each row execute function public.require_listing_directory();
drop trigger if exists listings_require_directory_update on public.listings;
create trigger listings_require_directory_update before update of directory_id on public.listings
for each row execute function public.require_listing_directory();

create index if not exists listing_admin_notes_updated_at_idx on public.listing_admin_notes (updated_at desc);
drop trigger if exists listing_admin_notes_set_updated_at on public.listing_admin_notes;
create trigger listing_admin_notes_set_updated_at before update on public.listing_admin_notes
for each row execute function public.set_updated_at();

alter table public.listing_admin_notes enable row level security;
revoke all on public.listing_admin_notes from public, anon;
grant select, insert, update, delete on public.listing_admin_notes to authenticated;

drop policy if exists "Admins can manage listing internal notes" on public.listing_admin_notes;
create policy "Admins can manage listing internal notes"
on public.listing_admin_notes for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create or replace function public.admin_update_listing(
  p_project_id uuid,
  p_listing_id uuid,
  p_status public.listing_status,
  p_published_url text,
  p_submitted_at timestamptz,
  p_published_at timestamptz,
  p_notes text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  update public.listings
  set status = p_status,
      published_url = p_published_url,
      submitted_at = p_submitted_at,
      published_at = p_published_at
  where id = p_listing_id and project_id = p_project_id;

  if not found then
    raise exception 'Listing not found' using errcode = 'P0002';
  end if;

  insert into public.listing_admin_notes (listing_id, notes)
  values (p_listing_id, coalesce(p_notes, ''))
  on conflict (listing_id) do update set notes = excluded.notes;
end;
$$;

revoke all on function public.admin_update_listing(uuid, uuid, public.listing_status, text, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.admin_update_listing(uuid, uuid, public.listing_status, text, timestamptz, timestamptz, text) to authenticated;
