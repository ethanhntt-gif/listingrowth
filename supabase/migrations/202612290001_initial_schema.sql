-- Listingrowth MVP schema. Apply with `supabase db push` or the Supabase SQL editor.
create extension if not exists pgcrypto;

create type public.account_role as enum ('admin', 'client');
create type public.listing_status as enum ('pending', 'in_progress', 'published', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role public.account_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  website_url text not null,
  description text not null default '',
  category text not null default '',
  logo_url text,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  directory_name text not null check (char_length(directory_name) between 1 and 160),
  directory_url text,
  submission_url text,
  status public.listing_status not null default 'pending',
  published_url text,
  submitted_at timestamptz,
  published_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, directory_name)
);

create index projects_user_id_created_at_idx on public.projects (user_id, created_at desc);
create index listings_project_id_status_idx on public.listings (project_id, status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();
create trigger listings_set_updated_at before update on public.listings
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- SECURITY DEFINER avoids recursive profile policies when checking an admin role.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'::public.account_role
  );
$$;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.listings enable row level security;

create policy "Users can read their own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Users can update their own profile without changing role"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (
  id = (select auth.uid())
  and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
);

create policy "Admins can manage profiles"
on public.profiles for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Clients can read their projects and admins can read all"
on public.projects for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Clients can create their own projects"
on public.projects for insert to authenticated
with check (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Clients can update their projects and admins can update all"
on public.projects for update to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()))
with check (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Clients can delete their projects and admins can delete all"
on public.projects for delete to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Clients can read listings in their projects and admins can read all"
on public.listings for select to authenticated
using (
  exists (
    select 1 from public.projects p
    where p.id = listings.project_id
      and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  )
);

create policy "Clients can add listings to their projects and admins can add all"
on public.listings for insert to authenticated
with check (
  exists (
    select 1 from public.projects p
    where p.id = listings.project_id
      and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  )
);

create policy "Clients can update listings in their projects and admins can update all"
on public.listings for update to authenticated
using (
  exists (
    select 1 from public.projects p
    where p.id = listings.project_id
      and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  )
)
with check (
  exists (
    select 1 from public.projects p
    where p.id = listings.project_id
      and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  )
);

create policy "Clients can delete listings in their projects and admins can delete all"
on public.listings for delete to authenticated
using (
  exists (
    select 1 from public.projects p
    where p.id = listings.project_id
      and (p.user_id = (select auth.uid()) or (select public.is_admin()))
  )
);

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
