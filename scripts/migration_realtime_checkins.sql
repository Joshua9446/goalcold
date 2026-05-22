-- =============================================================================
-- GoalCall — Real-Time Intent Check-in System (server-authoritative)
-- =============================================================================
--
-- This migration moves the anti-spam + envelope validation from the client to
-- the database, so a malicious or buggy client cannot spam the plans table or
-- create speculative far-future plans.
--
-- Constants below MUST stay in sync with utils/constants.ts:
--   INTENT_LATER_MAX_MIN       = 120 min
--   ACTIVE_AFTER_ARRIVAL_MIN   = 30  min
--   CHECKIN_COOLDOWN_MS        = 2   min
--   ARRIVAL_UPDATE_COOLDOWN_MS = 30  s
-- =============================================================================

-- 1) Track when the user last updated their arrival_time on the current plan.
--    Distinct from `last_seen` (heartbeat) and `created_at` (plan birth).
alter table public.plans
  add column if not exists arrival_updated_at timestamptz;

update public.plans
   set arrival_updated_at = created_at
 where arrival_updated_at is null;

alter table public.plans
  alter column arrival_updated_at set default now();

alter table public.plans
  alter column arrival_updated_at set not null;

-- 2) Atomic create-or-refresh RPC. Enforces:
--    - authentication
--    - arrival_time inside [-30 min .. +120 min] envelope
--    - 2-minute cooldown between different-court check-ins
--    - 30-second cooldown between arrival-time updates on same court
--    - single active plan per user (via existing unique constraint)
create or replace function public.create_or_refresh_plan(
  p_court_id text,
  p_arrival_time timestamptz
)
returns public.plans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_now timestamptz := now();
  v_existing public.plans;
  v_result public.plans;
  v_max_future constant interval := interval '120 minutes';
  v_max_past   constant interval := interval '30 minutes';
  v_court_cooldown    constant interval := interval '2 minutes';
  v_arrival_cooldown  constant interval := interval '30 seconds';
  v_wait_s int;
begin
  if v_user is null then
    raise exception 'No autenticado.' using errcode = '28000';
  end if;

  -- Envelope validation
  if p_arrival_time > v_now + v_max_future then
    raise exception 'Las llegadas a más de 2 horas no se permiten.';
  end if;
  if p_arrival_time < v_now - v_max_past then
    raise exception 'La hora de llegada ya pasó.';
  end if;

  select * into v_existing from public.plans where user_id = v_user;

  if found then
    if v_existing.court_id <> p_court_id then
      -- Cross-court cooldown
      if v_now - v_existing.created_at < v_court_cooldown then
        v_wait_s := ceil(extract(epoch from (
          v_court_cooldown - (v_now - v_existing.created_at)
        )));
        raise exception 'Espera % s antes de cambiar de pista.', v_wait_s;
      end if;
      -- Replace previous plan so created_at refreshes (cooldown anchor).
      delete from public.plans where user_id = v_user;
    else
      -- Same-court arrival-update cooldown
      if v_now - v_existing.arrival_updated_at < v_arrival_cooldown then
        v_wait_s := ceil(extract(epoch from (
          v_arrival_cooldown - (v_now - v_existing.arrival_updated_at)
        )));
        raise exception 'Espera % s antes de cambiar tu hora de llegada.', v_wait_s;
      end if;
    end if;
  end if;

  insert into public.plans (user_id, court_id, arrival_time, last_seen, arrival_updated_at)
  values (v_user, p_court_id, p_arrival_time, v_now, v_now)
  on conflict (user_id) do update
    set court_id           = excluded.court_id,
        arrival_time       = excluded.arrival_time,
        last_seen          = excluded.last_seen,
        arrival_updated_at = excluded.arrival_updated_at
  returning * into v_result;

  return v_result;
end;
$$;

revoke all on function public.create_or_refresh_plan(text, timestamptz) from public;
grant execute on function public.create_or_refresh_plan(text, timestamptz) to authenticated;

-- 3) Active-presence scan is already covered by `plans_active_idx`
--    (btree on last_seen desc, created in scripts/supabase.sql). No new
--    index needed here — adding one duplicates that coverage.
