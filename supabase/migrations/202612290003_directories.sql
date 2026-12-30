-- Global directory catalog. The listing-to-directory foreign key is added in
-- 202612290004_project_listings_management.sql after this catalog exists.
create table if not exists public.directories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 160),
  website_url text not null,
  submission_url text,
  domain_rating numeric(5, 2) check (domain_rating is null or domain_rating between 0 and 100),
  category text,
  pricing_type text not null default 'free' check (pricing_type in ('free', 'paid')),
  price numeric(10, 2) check (price is null or price >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint directories_paid_requires_price check (pricing_type = 'free' or price is not null)
);

create index if not exists directories_name_lower_idx on public.directories (lower(name));
create index if not exists directories_website_url_lower_idx on public.directories (lower(website_url));
create index if not exists directories_category_idx on public.directories (category);
create index if not exists directories_pricing_type_idx on public.directories (pricing_type);
create index if not exists directories_domain_rating_idx on public.directories (domain_rating desc nulls last);

drop trigger if exists directories_set_updated_at on public.directories;
create trigger directories_set_updated_at before update on public.directories
for each row execute function public.set_updated_at();

alter table public.directories enable row level security;
revoke all on public.directories from anon;
grant select, insert, update, delete on public.directories to authenticated;

drop policy if exists "Admins can read directories" on public.directories;
create policy "Admins can read directories"
on public.directories for select to authenticated
using ((select public.is_admin()));

drop policy if exists "Admins can create directories" on public.directories;
create policy "Admins can create directories"
on public.directories for insert to authenticated
with check ((select public.is_admin()));

drop policy if exists "Admins can update directories" on public.directories;
create policy "Admins can update directories"
on public.directories for update to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins can delete directories" on public.directories;
create policy "Admins can delete directories"
on public.directories for delete to authenticated
using ((select public.is_admin()));
