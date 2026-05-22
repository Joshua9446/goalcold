-- =============================================================================
-- GoalCall — Trust-the-user lifecycle migration
-- =============================================================================
--
-- Removes the heartbeat dependency from the plans lifecycle. A plan is now
-- counted on the court based purely on (now − created_at) and the tier the
-- user picked (derived from the arrival_time delta at insert time).
--
-- Counter activation windows (anchored to created_at):
--   "Ahora"   → starts at  0 min  → expires at 2h
--   "Pronto"  → starts at 15 min  → expires at 2h 15 min
--   "Luego"   → starts at 60 min  → expires at 3h
--
-- Anything past its window must be ignored by the client; this migration also
-- adds a `cancel_plan` RPC so the user can explicitly retract a plan from
-- the "No voy" button in Profile / Activity.
--
-- Constants below MUST stay in sync with utils/constants.ts.
-- =============================================================================

-- 1) Atomic cancel RPC. Deletes the caller's active plan (single row, due to
--    the user_id unique constraint on plans). No-op if the user has no plan.
create or replace function public.cancel_plan()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'No autenticado.' using errcode = '28000';
  end if;

  delete from public.plans where user_id = v_user;
end;
$$;

revoke all on function public.cancel_plan() from public;
grant execute on function public.cancel_plan() to authenticated;

-- 2) The existing `create_or_refresh_plan` keeps its envelope validation
--    (arrival_time inside [now − 30 min .. now + 120 min]) plus the two
--    cooldowns. With the new lifecycle the past-grace check is effectively
--    a defensive guard against client clock skew — no functional change
--    needed in the RPC body for this migration.
