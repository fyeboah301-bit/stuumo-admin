-- ============================================================================
-- Admin RBAC (Hybrid): roles + per-person permission overrides
-- SAFE to run: adds columns + a helper function. Does NOT change RLS.
-- Existing admins become full-access "manager" so no one loses access.
-- ============================================================================

-- 1) Columns on admins
alter table admins add column if not exists role text not null default 'manager';
alter table admins add column if not exists permissions jsonb not null default '{}'::jsonb;

alter table admins drop constraint if exists admins_role_check;
alter table admins add constraint admins_role_check
  check (role in ('manager','coordinator','specialist'));

-- keep every current admin a manager (full access)
update admins set role = 'manager' where role is null or role = '';

-- 2) Access helper — effective per-tab access for the current admin.
--    Managers: always true. Others: the stored permissions map (full map written
--    by the Team page), default false. Used by the app and, later, by RLS.
create or replace function admin_tab_access(p_tab text)
returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when a.id is null then false
    when coalesce(a.role,'manager') = 'manager' then true
    else coalesce((a.permissions ->> p_tab)::boolean, false)
  end
  from admins a where a.id = auth.uid();
$$;

-- is the current user a manager? (for the Team page update policy, step 2)
create or replace function is_manager()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from admins where id = auth.uid() and coalesce(role,'manager') = 'manager'
  );
$$;
