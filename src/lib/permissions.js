// Admin role-based access control (Hybrid model).
// Roles are presets; a manager can override individual tabs per admin.
// `permissions` on the admins row is a full { tabKey: boolean } map; when a key
// is missing we fall back to the role default (keeps new tabs forward-compatible).

// Canonical sections/tabs — the single source for the sidebar grouping,
// the Team page toggles, and the role defaults below.
export const SECTIONS = [
  { label: 'People', tabs: [
    ['applications', 'Applications'], ['registrations', 'Registrations'], ['certificates', 'Certificates'],
    ['documents', 'Documents'], ['videos', 'Intro Videos'], ['photos', 'Photo Reviews'],
    ['teachers', 'Teachers'], ['learners', 'Learners'], ['parents', 'Parents'], ['users', 'All Users'],
  ] },
  { label: 'Content', tabs: [
    ['reviews', 'Reviews'], ['sessions', 'Live Sessions'], ['bookings', 'Bookings'],
  ] },
  { label: 'Finance', tabs: [
    ['revenue', 'Revenue'], ['payments', 'Payments'], ['payouts', 'Payouts'], ['refunds', 'Refunds'], ['referrals', 'Referrals'],
  ] },
  { label: 'Platform', tabs: [
    ['onboarding', 'Onboarding'], ['quality', 'Quality Scores'], ['flags', 'Flags'], ['contact-flags', 'Contact Flags'],
    ['geography', 'Geography'], ['announcements', 'Announcements'], ['testimonials', 'Testimonials'], ['audit', 'Audit Log'],
  ] },
  { label: 'Administration', tabs: [
    ['team', 'Team & Access'],
  ] },
]

export const ALL_TABS = SECTIONS.flatMap(s => s.tabs.map(t => t[0]))
export const TAB_LABELS = Object.fromEntries(SECTIONS.flatMap(s => s.tabs))

// Finance tabs are the security-sensitive set (also RLS-gated server-side).
export const FINANCE_TABS = ['revenue', 'payments', 'payouts', 'refunds', 'referrals']

export const ROLES = ['manager', 'coordinator', 'specialist']
export const ROLE_LABELS = { manager: 'Manager', coordinator: 'Coordinator', specialist: 'Specialist' }
export const ROLE_BLURB = {
  manager: 'Full access, including Finance and this Team page.',
  coordinator: 'People, Content and Platform. No Finance, no Team page.',
  specialist: 'People, Content and Platform. No Finance, no Team page.',
}

// Default allowed tabs per role. Overview is always allowed (handled in canAccess).
const NON_FINANCE = ALL_TABS.filter(t => !FINANCE_TABS.includes(t) && t !== 'team')
export const ROLE_DEFAULTS = {
  manager: [...ALL_TABS],
  coordinator: [...NON_FINANCE],
  specialist: [...NON_FINANCE],
}

// Effective on/off map for a role + stored overrides (full map used in the Team UI).
export function effectiveMap(role, permissions) {
  const base = ROLE_DEFAULTS[role] || ROLE_DEFAULTS.specialist
  const map = {}
  for (const t of ALL_TABS) {
    map[t] = permissions && Object.prototype.hasOwnProperty.call(permissions, t)
      ? !!permissions[t]
      : base.includes(t)
  }
  return map
}

// Can this admin open a given tab? Overview is always allowed; managers always allowed.
// A missing role is treated as manager so a mis-seeded row never locks someone out.
export function canAccess(admin, tab) {
  if (!admin) return false
  if (tab === 'overview') return true
  const role = admin.role || 'manager'
  if (tab === 'team') return role === 'manager'
  if (role === 'manager') return true
  const perms = admin.permissions
  if (perms && Object.prototype.hasOwnProperty.call(perms, tab)) return !!perms[tab]
  return (ROLE_DEFAULTS[role] || ROLE_DEFAULTS.specialist).includes(tab)
}

// First tab this admin is allowed to see (used as a safe landing/fallback).
export function firstAllowedTab(admin) {
  if (canAccess(admin, 'overview')) return 'overview'
  return ALL_TABS.find(t => canAccess(admin, t)) || 'overview'
}
