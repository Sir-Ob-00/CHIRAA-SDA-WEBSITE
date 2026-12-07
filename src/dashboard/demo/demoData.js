import { createClerkFixtures, isClerkRole, quarterForPeriod } from './clerkModel'
import { createAdminFixtures, officerName } from './adminModel'
import { demoRoles, isDepartmentRole, isLocalRole, roleFor } from './roleConfig'
import { createTreasuryFixtures } from './treasuryModel'
export { demoRoles } from './roleConfig'

// Fictional records for the frontend preview. No real congregations or people.
export const demoChurches = [
  { id: 'cedar', name: 'Cedar Grove SDA', location: 'Demo community A' },
  { id: 'river', name: 'Riverstone SDA', location: 'Demo community B' },
  { id: 'hill', name: 'Hillview SDA', location: 'Demo community C' },
]
export const demoDepartments = [
  { id: 'ay', name: 'AY', fullName: 'Adventist Youth' }, { id: 'sabbath-school', name: 'Sabbath School' }, { id: 'women', name: 'Women’s Ministry' },
  { id: 'men', name: 'Men’s Ministry' }, { id: 'children', name: 'Children’s Ministry' },
  { id: 'music', name: 'Music Department' },
]
export const churchName = (id, state) => (state?.congregations || demoChurches).find(church => church.id === id)?.name || 'Unknown church'
export const departmentName = id => demoDepartments.find(department => department.id === id)?.name || 'Unknown department'
const legacyAssignmentFixtures = demoRoles.flatMap(role => {
  const churches = isLocalRole(role.id) ? demoChurches : [null]
  const departments = isDepartmentRole(role.id) ? demoDepartments : [null]
  return churches.flatMap(church => departments.map(department => ({
    id: `${role.id}:${church?.id || 'district'}:${department?.id || 'all'}`,
    role: role.id, churchId: church?.id || null, departmentId: department?.id || null,
    name: `Sample ${role.name}${church ? ` (${church.name})` : ''}${department ? ` · ${department.name}` : ''}`,
    email: `${role.id}.${church?.id || 'district'}.${department?.id || 'all'}@example.com`,
    status: 'Active',
  })))
})
const adminFixtures = createAdminFixtures(demoChurches, demoDepartments, legacyAssignmentFixtures)

const baseDemoState = {
  version: 4,
  ...adminFixtures,
  session: { role: 'system-admin', churchId: 'cedar', departmentId: 'ay', periodId: '2026-12' },
  profileOverrides: {},
  notificationsRead: [],
  programmes: [
    { id: 'p1', churchId: 'cedar', departmentId: 'ay', title: 'Youth service afternoon', date: '2026-12-05', status: 'Completed', description: 'Fictional community clean-up and fellowship.', expectedAttendance: 32 },
    { id: 'p2', churchId: 'cedar', departmentId: 'music', title: 'Songs of hope rehearsal', date: '2026-12-12', status: 'Planned', description: 'A sample choir practice and welcome session.', expectedAttendance: 20 },
    { id: 'p3', churchId: 'river', departmentId: 'women', title: 'Fellowship and encouragement', date: '2026-12-05', status: 'Completed', description: 'Fictional prayer and fellowship gathering.', expectedAttendance: 24 },
    { id: 'p4', churchId: 'hill', departmentId: 'children', title: 'Children’s Bible discovery', date: '2026-12-06', status: 'Completed', description: 'Sample Bible stories, music and crafts.', expectedAttendance: 18 },
    { id: 'p5', churchId: 'cedar', departmentId: 'ay', title: 'Youth leadership circle', date: '2026-12-19', status: 'Planned', description: 'A fictional mentoring and planning session.', expectedAttendance: 16 },
    { id: 'p7', churchId: 'river', departmentId: 'ay', title: 'AY leadership workshop', date: '2026-12-13', status: 'Planned', description: 'Fictional district youth leadership session.', expectedAttendance: 26 },
    { id: 'p8', churchId: 'cedar', departmentId: 'sabbath-school', title: 'Sabbath School lesson circle', date: '2026-12-05', status: 'Completed', description: 'Sample lesson study and fellowship.', expectedAttendance: 28 },
    { id: 'p9', churchId: 'river', departmentId: 'sabbath-school', title: 'Sabbath School outreach planning', date: '2026-12-19', status: 'Planned', description: 'Fictional outreach planning.', expectedAttendance: 19 },
    { id: 'p10', churchId: 'cedar', departmentId: 'ay', title: 'November AY reflection', date: '2026-11-21', status: 'Completed', description: 'Fictional prior-period programme.', expectedAttendance: 20 },
    { id: 'p6', churchId: 'river', departmentId: 'men', title: 'Neighbourhood service planning', date: '2026-12-20', status: 'Planned', description: 'A sample volunteer planning meeting.', expectedAttendance: 14 },
  ],
  reports: [
    { id: 'r4', programmeId: 'p8', churchId: 'cedar', departmentId: 'sabbath-school', month: '2026-12', attendance: 27, summary: 'Fictional lesson-study circle completed.', outcomes: 'Sample discussion groups took part.', challenges: 'None in this demo.', nextSteps: 'Prepare the next sample lesson.', status: 'Submitted', reviewNote: '', history: [{ action: 'Submitted', actor: 'Sample Local Department Leader', at: '2026-12-06T13:00:00Z' }] },
    { id: 'r5', programmeId: 'p10', churchId: 'cedar', departmentId: 'ay', month: '2026-11', attendance: 19, summary: 'Fictional November reflection.', outcomes: 'Sample plans reviewed.', challenges: 'None.', nextSteps: 'Prepare December programme.', status: 'Approved', reviewNote: 'Sample previous-period approval.', history: [{ action: 'Approved', actor: 'Sample District Department Leader', at: '2026-11-30T09:00:00Z' }] },
    { id: 'r1', programmeId: 'p1', churchId: 'cedar', departmentId: 'ay', month: '2026-12', attendance: 30, summary: 'Fictional volunteers completed the afternoon programme.', outcomes: 'Three sample service activities completed.', challenges: 'Some materials arrived late.', nextSteps: 'Confirm supplies before the next activity.', status: 'Draft', reviewNote: '', history: [{ action: 'Draft created', actor: 'Demo Department Leader', at: '2026-12-06T10:00:00Z' }] },
    { id: 'r2', programmeId: 'p3', churchId: 'river', departmentId: 'women', month: '2026-12', attendance: 22, summary: 'A fictional fellowship meeting brought the group together.', outcomes: 'A sample support rota was prepared.', challenges: 'Limited meeting space.', nextSteps: 'Arrange a larger room.', status: 'Submitted', reviewNote: '', history: [{ action: 'Submitted', actor: 'Demo Church Admin', at: '2026-12-06T11:00:00Z' }] },
    { id: 'r3', programmeId: 'p4', churchId: 'hill', departmentId: 'children', month: '2026-12', attendance: 18, summary: 'Fictional children took part in stories and music.', outcomes: 'All planned sample activities completed.', challenges: 'None reported in this demo.', nextSteps: 'Prepare the next lesson.', status: 'Approved', reviewNote: 'Clear sample report. Thank you.', history: [{ action: 'Submitted', actor: 'Demo Department Leader', at: '2026-12-06T12:00:00Z' }, { action: 'Approved', actor: 'Demo District Admin', at: '2026-12-07T09:00:00Z' }] },
  ],
  members: Array.from({ length: 12 }, (_, index) => ({
    id: `m${index + 1}`, name: `Demo Member ${String(index + 1).padStart(3, '0')}`,
    churchId: demoChurches[Math.floor(index / 4)].id, departmentId: demoDepartments[index % 5].id,
    status: index % 4 === 3 ? 'Inactive' : 'Active', email: `member${index + 1}@example.com`,
  })),
  finance: [
    { id: 'f1', churchId: 'cedar', kind: 'Income', category: 'Sample offering', amount: 1250, date: '2026-12-05', note: 'Fictional amount, not a real donation.' },
    { id: 'f2', churchId: 'cedar', kind: 'Expense', category: 'Sample programme supplies', amount: 180, date: '2026-12-05', note: 'Fictional expense.' },
    { id: 'f3', churchId: 'river', kind: 'Income', category: 'Sample offering', amount: 860, date: '2026-12-05', note: 'Fictional amount.' },
    { id: 'f4', churchId: 'hill', kind: 'Income', category: 'Sample offering', amount: 640, date: '2026-12-05', note: 'Fictional amount.' },
  ],
}

export const initialDemoState = { ...baseDemoState, ...createClerkFixtures(baseDemoState.members, baseDemoState.congregations), ...createTreasuryFixtures(baseDemoState.congregations) }

export const demoReportingPeriods = [
  { id: '2026-09', label: 'September 2026', startsOn: '2026-09-01', endsOn: '2026-09-30', status: 'Closed' },
  { id: '2026-11', label: 'November 2026', startsOn: '2026-11-01', endsOn: '2026-11-30', status: 'Closed' },
  { id: '2026-12', label: 'December 2026', startsOn: '2026-12-01', endsOn: '2026-12-31', status: 'Open' },
  { id: '2027-01', label: 'January 2027', startsOn: '2027-01-01', endsOn: '2027-01-31', status: 'Upcoming' },
]

export const demoNotifications = [
  { id: 'demo-welcome', title: 'Demo workspace ready', message: 'All assignments and operational records are fictional. Use Demo role to explore another experience.', path: '/cdsdac/profile' },
  { id: 'demo-period', title: 'Reporting periods available', message: 'Change the reporting period in your active assignment to inspect another sample month.', path: '/cdsdac/dashboard' },
]

export function activeAssignment(session, state = initialDemoState) {
  const role = roleFor(session.role)
  const matches = item => item.role === session.role && item.status === 'Active' && (!isLocalRole(session.role) || item.churchId === session.churchId) && (!isDepartmentRole(session.role) || item.departmentId === session.departmentId) && state.officers.some(officer => officer.id === item.officerId && officer.status === 'Active')
  const assignment = state.assignments.find(item => item.id === session.assignmentId && matches(item)) || state.assignments.find(matches)
  const record = state.officers.find(item => item.id === assignment?.officerId)
  const officer = record ? { ...record, name: officerName(state, record), role: session.role } : { id: `unassigned:${session.role}`, name: 'Unassigned demo preview', email: 'preview@example.com', role: session.role, status: 'Unassigned' }
  const scope = role.scope === 'system' ? 'System-wide' : isDepartmentRole(role.id)
    ? `${isLocalRole(role.id) ? 'Local' : 'District'} ${departmentName(session.departmentId)}${isLocalRole(role.id) ? ` · ${churchName(session.churchId, state)}` : ''}`
    : isLocalRole(role.id) ? churchName(session.churchId, state) : `${state.settings.districtLabel} · all sample congregations`
  return { role, officer, assignment, scope, period: demoReportingPeriods.find(period => period.id === session.periodId) || demoReportingPeriods.find(period => period.id === '2026-12') }
}
export function inDemoScope(session, record) {
  return (!isLocalRole(session.role) || record.churchId === session.churchId) && (!isDepartmentRole(session.role) || record.departmentId === session.departmentId)
}
export function scopedDemo(state) {
  const filter = rows => rows.filter(row => inDemoScope(state.session, row))
  const inPeriod = row => (row.month || row.date?.slice(0, 7)) === state.session.periodId
  return {
    programmes: canDemoVisit(state.session.role, 'programmes') ? filter(state.programmes).filter(inPeriod) : [], reports: canDemoVisit(state.session.role, 'reports') ? filter(state.reports).filter(inPeriod) : [],
    members: canDemoVisit(state.session.role, 'members') ? filter(state.members) : [],
    finance: canDemoVisit(state.session.role, 'finance') ? filter(state.finance).filter(inPeriod) : [],
  }
}
export function canDemoVisit(role, section) { return demoRoles.some(item => item.id === role && item.sections.includes(section)) }
export function notificationsFor(state) {
  const role = roleFor(state.session.role)
  const reports = (isClerkRole(state.session.role) ? [] : scopedDemo(state).reports).filter(report => (role.review && report.status === 'Submitted') || (role.submit && report.status === 'Returned'))
  const clerkNotifications = state.clerkReports.filter(report => report.quarter === quarterForPeriod(state.session.periodId) && (state.session.role === 'district-clerk' ? ['Submitted', 'Resubmitted'].includes(report.status) : state.session.role === 'local-church-clerk' && report.churchId === state.session.churchId && report.status === 'Correction requested')).map(report => ({ id: `clerk:${report.id}:${report.status}:${report.history.length}`, title: report.status === 'Correction requested' ? 'Quarterly report needs correction' : 'Quarterly report awaiting review', message: `${churchName(report.churchId, state)} - ${report.quarter}`, path: `/cdsdac/${state.session.role === 'district-clerk' ? 'clerk-inbox' : 'clerk-reports'}/${report.id}` }))
  return [...clerkNotifications, ...reports.map(report => ({
    id: `${report.id}:${report.status}:${report.history.length}`, title: report.status === 'Returned' ? 'Report needs changes' : 'Report awaiting review',
    message: `${churchName(report.churchId, state)} · ${departmentName(report.departmentId)} · ${report.month}`,
    path: `/cdsdac/reports?report=${report.id}`,
  })), ...demoNotifications.filter(item => item.id !== 'demo-period' || state.settings.showReminders)]
}
