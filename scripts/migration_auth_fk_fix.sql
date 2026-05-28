-- Auth integrity fix: tie profiles to auth users + harden the sync trigger.
-- Run this after scripts/supabase.sql in the Supabase SQL editor. Idempotent.
--
-- Problem this fixes:
--   public.users.id had no FK to auth.users(id). Deleting an auth user left an
--   orphaned profile row; a later signup reusing that email then collided with
--   the `users_email_key` unique constraint, the trigger raised, and the whole
--   auth signup rolled back with "Database error saving new user" (hit notably
--   on Google sign-in re-using an email from an earlier email/password signup).

-- 1. Remove orphaned profile rows (profile with no matching auth user).
--    Required before the FK can be added. Cascades to their stale plans.
delete from public.users u
where not exists (select 1 from auth.users a where a.id = u.id);

-- 2. Add the FK with ON DELETE CASCADE if it isn't there yet.
do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_name = 'users_id_fkey'
      and table_name = 'users'
      and constraint_type = 'FOREIGN KEY'
  ) then
    alter table public.users
      add constraint users_id_fkey
      foreign key (id) references auth.users (id) on delete cascade;
  end if;
end $$;

-- 3. Resilient sync trigger: never abort auth signup on a profile-sync error.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, name, age)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    nullif((new.raw_user_meta_data->>'age')::int, 0)
  )
  on conflict (id) do update
  set
    email = excluded.email,
    name = coalesce(excluded.name, public.users.name),
    age = coalesce(excluded.age, public.users.age);
  return new;
exception
  when others then
    raise warning 'handle_new_auth_user failed for %: %', new.id, sqlerrm;
    return new;
end;
$$;
