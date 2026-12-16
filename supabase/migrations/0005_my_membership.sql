-- SX inquiry-intake slice — self-service context read model (Task 1.4).
-- my_membership returns ONLY the calling user's own membership row joined with
-- its role's module list, so the client can resolve the signed-in user's
-- tenant / role / allowed-locations after Supabase Auth sign-in.
--
-- Additive, non-destructive: a new security_invoker view. RLS on the base
-- tables still applies as the caller; the explicit `user_id = auth.uid()`
-- filter also hides other members an admin could otherwise see via wm_select.
create or replace view my_membership
with (security_invoker = true) as
select
  m.workspace_id,
  m.user_id,
  m.role_key,
  m.location_ids,
  m.all_locations,
  r.modules
from workspace_memberships m
join roles r on r.key = m.role_key
where m.user_id = auth.uid();

grant select on my_membership to authenticated;
