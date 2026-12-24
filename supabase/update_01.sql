-- অ্যাডমিন প্যানেল থেকে অ্যাডমিন যোগ করা (Supabase SQL Editor-এ একবার Run করুন)
create or replace function public.add_admin(target_email text)
returns text language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(target_email));
  if uid is null then return 'no_user'; end if;
  insert into public.admin_users (user_id, email, note)
  values (uid, lower(trim(target_email)), 'Added from admin panel')
  on conflict do nothing;
  return 'ok';
end $$;

create or replace function public.list_admins()
returns table (email text) language sql stable security definer set search_path = public as $$
  select au.email from public.admin_users au where public.is_admin() order by au.created_at;
$$;

revoke all on function public.add_admin(text) from public, anon;
revoke all on function public.list_admins() from public, anon;
grant execute on function public.add_admin(text) to authenticated;
grant execute on function public.list_admins() to authenticated;
