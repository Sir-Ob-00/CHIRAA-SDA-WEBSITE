import { contentAccess, websiteNavigation } from './contentAssignments'
import { roleFor, isLocalRole } from './roleConfig'
import { wcmSections } from '../../content/defaults'

const operations = [
  { section: 'dashboard', label: 'Overview', path: 'dashboard', icon: 'overview' },
  { section: 'churches', label: 'Congregations', path: 'churches', icon: 'church' },
  { section: 'members', label: 'Membership', path: 'members', icon: 'users' },
  { section: 'programmes', label: 'Programmes', path: 'programmes', icon: 'calendar' },
  { section: 'ministries', label: 'Departments', path: 'ministries', icon: 'departments' },
  { section: 'reports', label: 'Reports', path: 'reports', icon: 'reports' },
  { section: 'finance', label: 'Finance', path: 'finance', icon: 'finance' },
]
export function navigationFor(roleId, state) {
  if (!roleId) return []
  const role = roleFor(roleId)
  const website = { label: 'Website', items: websiteNavigation(state ? contentAccess(state) : role.wcm ? { editable: true } : null) }
  const pastor = [operations[0], operations[1], { ...operations[3], label: 'District Calendar', path: 'district-calendar' }, operations[5]]
  const districtClerk = [operations[0], { section: 'membership-statistics', label: 'Membership Statistics', path: 'membership-statistics', icon: 'users' }, { section: 'clerk-inbox', label: 'Report Inbox', path: 'clerk-inbox', icon: 'reports' }, { section: 'district-reports', label: 'District Reports', path: 'district-reports', icon: 'reports' }, { section: 'transfer-tracker', label: 'Transfer Tracker', path: 'transfer-tracker', icon: 'church' }]
  const localClerk = [operations[0], { ...operations[2], label: 'Members' }, { section: 'baptisms', label: 'Baptisms', path: 'baptisms', icon: 'users' }, { section: 'transfers', label: 'Membership Transfers', path: 'transfers', icon: 'church' }, { section: 'attendance', label: 'Attendance', path: 'attendance', icon: 'calendar' }, { section: 'clerk-reports', label: 'Clerk Reports', path: 'clerk-reports', icon: 'reports' }]
  const districtTreasury = [operations[0], { section: 'treasury-summaries', label: 'Congregation Summaries', path: 'treasury-summaries', icon: 'finance' }, { section: 'treasury-inbox', label: 'Report Inbox', path: 'treasury-inbox', icon: 'reports' }, { section: 'consolidated-reports', label: 'Consolidated Reports', path: 'consolidated-reports', icon: 'reports' }]
  const localTreasury = [operations[0], { section: 'treasury-receipts', label: 'Receipts and Giving', path: 'treasury-receipts', icon: 'finance' }, { section: 'treasury-expenses', label: 'Expenses', path: 'treasury-expenses', icon: 'finance' }, { section: 'treasury-documents', label: 'Supporting Documents', path: 'treasury-documents', icon: 'reports' }, { section: 'treasury-reports', label: 'Treasury Reports', path: 'treasury-reports', icon: 'reports' }]
  if (roleId.endsWith('department-leader')) {
    const district = roleId === 'district-department-leader'
    return [{ label: district ? 'District Operations' : 'Local Church Operations', items: [operations[0],
      ...(district ? [{ section: 'reports', label: 'Local Department Reports', path: 'reports', icon: 'reports' }] : []),
      { ...operations[3], label: district ? 'District Programmes' : 'Programmes' },
      { section: 'department-attendance', label: district ? 'Attendance Summaries' : 'Attendance', path: 'department-attendance', icon: 'users' },
      { section: district ? 'department-district-reports' : 'reports', label: district ? 'District Department Reports' : 'Department Reports', path: district ? 'department-district-reports' : 'reports', icon: 'reports' },
    ] }, website]
  }
  return [
    { label: 'System Administration', items: role.id === 'system-admin' ? [operations[0], operations[1], { ...operations[4], path: 'departments' }, { section: 'users', label: 'User Accounts', path: 'users', icon: 'users' }, { section: 'assignments', label: 'Role Assignments', path: 'assignments', icon: 'users' }, { section: 'audit', label: 'Audit Log', path: 'audit', icon: 'reports' }, { section: 'settings', label: 'Settings', path: 'settings', icon: 'departments' }] : [] },
    { label: 'District Operations', items: roleId === 'district-pastor' ? pastor : roleId === 'district-clerk' ? districtClerk : roleId === 'district-treasury' ? districtTreasury : isLocalRole(roleId) ? [] : operations.filter(item => role.sections.includes(item.section) && (role.id !== 'system-admin' || !['dashboard', 'churches', 'ministries'].includes(item.section))) },
    { label: 'Local Church Operations', items: roleId === 'local-church-clerk' ? localClerk : roleId === 'local-treasurer' ? localTreasury : isLocalRole(roleId) ? operations.filter(item => role.sections.includes(item.section)) : [] },
    website,
  ].filter(group => group.items.length)
}
export function dashboardRouteTitle(pathname) {
  const path = pathname.replace(/^\/cdsdac\/?/, '').replace(/\/$/, '')
  if (path === 'department-attendance') return 'Department attendance'
  if (path === 'department-district-reports') return 'District Department Reports'
  if (path === 'district-calendar') return 'District Calendar'
  if (path === 'events') return 'Programmes'
  if (path === 'departments') return 'Departments'
  if (path === 'members/new') return 'Add member · FF03'
  if (path === 'members/imports/new') return 'Upload completed form'
  if (path === 'members/imports') return 'Membership import history'
  if (path.startsWith('members/imports/')) return 'Review membership import'
  if (path.startsWith('members/documents/')) return 'Original membership form'
  if (path.startsWith('members/') && path.endsWith('/edit')) return 'Edit member · FF03'
  if (path.startsWith('members/')) return 'Member details'
  if (path.startsWith('clerk-reports/')) return 'Quarterly clerk report'
  if (path.startsWith('clerk-inbox/')) return 'Quarterly report review'
  if (path.startsWith('treasury-reports/')) return 'Treasury report'
  if (path.startsWith('treasury-inbox/')) return 'Treasury report review'
  const clerkTitles = { baptisms: 'Baptisms', transfers: 'Membership Transfers', attendance: 'Attendance', 'clerk-reports': 'Clerk Reports', 'membership-statistics': 'Membership Statistics', 'clerk-inbox': 'Report Inbox', 'district-reports': 'District Reports', 'transfer-tracker': 'Transfer Tracker' }
  if (clerkTitles[path]) return clerkTitles[path]
  const treasuryTitles = { 'treasury-receipts': 'Receipts and Giving', 'treasury-expenses': 'Expenses', 'treasury-documents': 'Supporting Documents', 'treasury-reports': 'Treasury Reports', 'treasury-summaries': 'Congregation Summaries', 'treasury-inbox': 'Report Inbox', 'consolidated-reports': 'Consolidated Reports' }
  if (treasuryTitles[path]) return treasuryTitles[path]
  if (path.startsWith('churches/')) return 'Congregation details'
  if (path.startsWith('departments/')) return 'Department details'
  if (path.startsWith('officers/') || path.startsWith('users/')) return 'Officer details'
  if (path === 'users') return 'User Accounts'
  if (path === 'assignments') return 'Role Assignments'
  if (path === 'assignments/new') return 'Add role assignment'
  if (path.startsWith('assignments/officers/')) return 'Manage officer roles'
  if (path === 'audit') return 'Audit Log'
  if (path === 'settings') return 'Settings'
  if (path === 'profile') return 'My profile'
  if (path === 'notifications') return 'Notifications'
  if (path.startsWith('wcm/pages/')) return path.endsWith('/new') ? 'WCM · Add page' : 'WCM · Edit page'
  if (path === 'wcm/pages') return 'WCM · Custom pages'
  if (path.startsWith('wcm')) return `WCM · ${wcmSections.find(section => `wcm/${section.id}` === path)?.label || 'Website content'}`
  return operations.find(item => item.path === path)?.label || ({ officers: 'Officer directory', periods: 'Reporting periods' })[path] || 'Dashboard'
}
