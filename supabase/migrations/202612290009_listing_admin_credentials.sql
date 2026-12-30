create table if not exists public.listing_admin_credentials (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  login_name text not null default '',
  password text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists listing_admin_credentials_updated_at_idx
  on public.listing_admin_credentials (updated_at desc);

drop trigger if exists listing_admin_credentials_set_updated_at on public.listing_admin_credentials;
create trigger listing_admin_credentials_set_updated_at
before update on public.listing_admin_credentials
for each row execute function public.set_updated_at();

alter table public.listing_admin_credentials enable row level security;
revoke all on public.listing_admin_credentials from public, anon;
grant select, insert, update, delete on public.listing_admin_credentials to authenticated;

drop policy if exists "Admins can manage listing credentials" on public.listing_admin_credentials;
create policy "Admins can manage listing credentials"
on public.listing_admin_credentials for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create or replace function public.admin_update_listing_quick(
  p_project_id uuid,
  p_listing_id uuid,
  p_status public.listing_status,
  p_published_url text,
  p_login text,
  p_password text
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
      published_url = p_published_url
  where id = p_listing_id and project_id = p_project_id;

  if not found then
    raise exception 'Listing not found' using errcode = 'P0002';
  end if;

  insert into public.listing_admin_credentials (listing_id, login_name, password)
  values (p_listing_id, coalesce(p_login, ''), coalesce(p_password, ''))
  on conflict (listing_id) do update
  set login_name = excluded.login_name,
      password = excluded.password;
end;
$$;

revoke all on function public.admin_update_listing_quick(uuid, uuid, public.listing_status, text, text, text) from public, anon;
grant execute on function public.admin_update_listing_quick(uuid, uuid, public.listing_status, text, text, text) to authenticated;
