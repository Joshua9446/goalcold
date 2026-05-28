-- GoalCall MVP schema (Madrid)

-- Extensions
create extension if not exists "pgcrypto";

-- Tables
create table if not exists public.users (
  -- FK + cascade: profile lifetime is tied to the auth user, so deleting an
  -- auth user removes its profile and we never get orphaned rows that would
  -- collide with the email unique constraint on a later signup.
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text unique,
  age int,
  created_at timestamptz not null default now()
);

create table if not exists public.courts (
  id text primary key,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  district text,
  created_at timestamptz not null default now()
);

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  court_id text not null references public.courts(id) on delete cascade,
  arrival_time timestamptz not null,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  constraint plans_one_active_per_user unique (user_id)
);

create index if not exists plans_active_idx on public.plans (last_seen desc);
create index if not exists plans_court_idx on public.plans (court_id);

-- Keep public.users in sync with auth.users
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
  -- A profile-sync hiccup must NEVER abort the auth signup. ensureUserProfile()
  -- reconciles the row on the first authenticated request.
  when others then
    raise warning 'handle_new_auth_user failed for %: %', new.id, sqlerrm;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

-- Realtime
alter publication supabase_realtime add table public.plans;

-- RLS
alter table public.users enable row level security;
alter table public.courts enable row level security;
alter table public.plans enable row level security;

-- Policies
-- Courts are public readable.
drop policy if exists "courts_read" on public.courts;
create policy "courts_read" on public.courts
for select using (true);

-- Users: authenticated can read (needed to compute avg_age via join).
-- If you want tighter privacy later, replace this with a SECURITY DEFINER view/RPC that exposes only aggregates.
drop policy if exists "users_read_own" on public.users;
drop policy if exists "users_read_auth" on public.users;
create policy "users_read_auth" on public.users
for select using (auth.role() = 'authenticated');

drop policy if exists "users_upsert_own" on public.users;
create policy "users_upsert_own" on public.users
for insert with check (auth.uid() = id);

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own" on public.users
for update using (auth.uid() = id) with check (auth.uid() = id);

-- Plans: authenticated users can read all plans (needed for live counts), but only write their own row.
drop policy if exists "plans_read_all" on public.plans;
create policy "plans_read_all" on public.plans
for select using (auth.role() = 'authenticated');

drop policy if exists "plans_upsert_own" on public.plans;
create policy "plans_upsert_own" on public.plans
for insert with check (auth.uid() = user_id);

drop policy if exists "plans_update_own" on public.plans;
create policy "plans_update_own" on public.plans
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "plans_delete_own" on public.plans;
create policy "plans_delete_own" on public.plans
for delete using (auth.uid() = user_id);
