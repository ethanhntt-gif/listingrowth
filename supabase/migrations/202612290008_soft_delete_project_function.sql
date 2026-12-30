create or replace function public.soft_delete_project(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  update public.projects
  set deleted = true
  where id = p_project_id
    and deleted = false
    and (user_id = (select auth.uid()) or (select public.is_admin()));

  if not found then
    raise exception 'Active project not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.soft_delete_project(uuid) from public, anon;
grant execute on function public.soft_delete_project(uuid) to authenticated;
