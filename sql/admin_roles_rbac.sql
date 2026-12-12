-- ============================================================================
-- Admin RBAC (Hybrid): roles + per-person permission overrides + Finance lock
-- Idempotent. Safe ordering: columns -> helpers -> RLS policies.
-- Existing admins become full-access "manager" so no one loses access.
-- ============================================================================

-- 1) Columns on admins -------------------------------------------------------
alter table admins add column if not exists role text not null default 'manager';
alter table admins add column if not exists permissions jsonb not null default '{}'::jsonb;

alter table admins drop constraint if exists admins_role_check;
alter table admins add constraint admins_role_check
  check (role in ('manager','coordinator','specialist'));

update admins set role = 'manager' where role is null or role = '';

-- 2) Helper functions (security definer -> bypass RLS, no recursion) ----------
create or replace function admin_tab_access(p_tab text)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when a.id is null then false
    when coalesce(a.role,'manager') = 'manager' then true
    else coalesce((a.permissions ->> p_tab)::boolean, false)
  end
  from admins a where a.id = auth.uid();
$$;

create or replace function is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where id = auth.uid() and coalesce(role,'manager') = 'manager');
$$;

-- 3) admins: all admins may read (audit names, Team list); only managers edit -
drop policy if exists "admins read admins" on admins;
create policy "admins read admins" on admins
  for select using (is_admin());

drop policy if exists "managers update admins" on admins;
create policy "managers update admins" on admins
  for update using (is_manager()) with check (is_manager());

-- 4) payments: only Finance-permitted admins can read all payments -----------
drop policy if exists "finance admins read payments" on payments;
create policy "finance admins read payments" on payments
  for select using (admin_tab_access('payments'));

-- 5) referral_rewards: Finance-scope the admin read + update -----------------
drop policy if exists "finance admins read referrals" on referral_rewards;
create policy "finance admins read referrals" on referral_rewards
  for select using (admin_tab_access('referrals'));

drop policy if exists "Admins can update any referral" on referral_rewards;
drop policy if exists "finance admins update referrals" on referral_rewards;
create policy "finance admins update referrals" on referral_rewards
  for update using (admin_tab_access('referrals')) with check (admin_tab_access('referrals'));
