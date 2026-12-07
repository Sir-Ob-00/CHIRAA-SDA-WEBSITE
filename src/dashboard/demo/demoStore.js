import { clerkActions, createClerkFixtures, reduceClerk } from './clerkModel'
import { createTreasuryFixtures, reduceTreasury, treasuryActions } from './treasuryModel'
import { adminActions, reduceAdmin } from './adminModel'
import { useSyncExternalStore } from 'react'
import { activeAssignment, demoDepartments, demoReportingPeriods, demoRoles, initialDemoState, inDemoScope, notificationsFor } from './demoData'
import { legacyRoles, roleFor } from './roleConfig'

export const DEMO_STORAGE_KEY = 'chiraa.role-demo.v1'
const eventName = 'chiraa:role-demo'
let rawCache
let stateCache = initialDemoState
const requireValue = (condition, message) => { if (!condition) throw new Error(message) }
const validCount = value => Number.isInteger(Number(value)) && Number(value) >= 0

export function reduceDemo(state, action) {
  if (clerkActions.includes(action.type)) return reduceClerk(state, action)
  if (treasuryActions.includes(action.type)) return reduceTreasury(state, action)
  if (adminActions.includes(action.type)) return reduceAdmin(state, action)
  const next = structuredClone(state)
  const session = state.session
  const role = roleFor(session.role)
  const scope = row => requireValue(inDemoScope(session, row), 'That record is outside this demo role’s scope.')
  const id = () => action.id || crypto.randomUUID()
  const churchValid = churchId => state.congregations.some(church => church.id === churchId)
  const departmentValid = departmentId => demoDepartments.some(department => department.id === departmentId)
  const stamp = action.at || new Date().toISOString()
  const actor = `Demo ${demoRoles.find(role => role.id === session.role).name}`
  if (action.type === 'session') {
    next.session = { ...session, ...action.value }
    if (['role', 'churchId', 'departmentId'].some(key => action.value[key] !== undefined && action.value[key] !== session[key]) && !action.value.assignmentId) next.session.assignmentId = null
    requireValue(demoRoles.some(role => role.id === next.session.role) && churchValid(next.session.churchId) && departmentValid(next.session.departmentId) && demoReportingPeriods.some(period => period.id === next.session.periodId), 'Choose a valid demo role and scope.')
  } else if (action.type === 'reset') {
    return { ...structuredClone(initialDemoState), session: { ...session } }
  } else if (action.type === 'profile') {
    const assignment = activeAssignment(session, state)
    requireValue(state.officers.some(officer => officer.id === assignment.officer.id), 'No sample officer is assigned to this preview.')
    requireValue(action.value.name.trim(), 'Enter a fictional display name.')
    next.profileOverrides[assignment.officer.id] = { name: action.value.name.trim() }
  } else if (action.type === 'notification-read') {
    const allowed = notificationsFor(state).map(item => item.id)
    const ids = action.all ? allowed : [action.notificationId]
    requireValue(ids.every(value => allowed.includes(value)), 'Choose a notification in the current assignment.')
    const officerId = activeAssignment(session, state).officer.id
    next.notificationsRead = [...new Set([...next.notificationsRead, ...ids.map(value => `${officerId}:${value}`)])]
  } else if (action.type === 'programme') {
    requireValue(role.programmeWrite, 'This role previews programmes without editing them.')
    const value = action.value
    scope(value)
    const existing = state.programmes.find(row => row.id === value.id)
    if (value.id) { requireValue(existing, 'Programme no longer exists.'); scope(existing) }
    requireValue(churchValid(value.churchId) && departmentValid(value.departmentId) && value.title.trim() && /^\d{4}-\d{2}-\d{2}$/.test(value.date) && ['Planned', 'Completed'].includes(value.status) && validCount(value.expectedAttendance), 'Enter a title, date, valid scope and non-negative attendance.')
    const row = { ...value, id: existing?.id || id(), expectedAttendance: Number(value.expectedAttendance) }
    if (existing) {
      requireValue(!state.reports.some(report => report.programmeId === existing.id) || (existing.churchId === row.churchId && existing.departmentId === row.departmentId), 'A programme with a report must keep its church and department.')
      next.programmes = next.programmes.map(item => item.id === row.id ? row : item)
    } else next.programmes.push(row)
  } else if (action.type === 'report') {
    requireValue(role.submit, 'Switch to a Local Church Clerk or Local Department Leader to submit a report.')
    const value = action.value
    const programme = state.programmes.find(row => row.id === value.programmeId)
    requireValue(programme, 'Choose a programme.'); scope(programme)
    const existing = state.reports.find(row => row.id === value.id)
    if (value.id) { requireValue(existing, 'Report no longer exists.'); scope(existing); requireValue(['Draft', 'Returned'].includes(existing.status), 'Only drafts and returned reports can be edited.'); requireValue(existing.programmeId === programme.id, 'Keep the original programme when editing a report.') }
    requireValue(!state.reports.some(row => row.programmeId === programme.id && row.id !== value.id), 'That programme already has a report. Edit its existing report.')
    requireValue(/^\d{4}-\d{2}$/.test(value.month) && validCount(value.attendance), 'Enter a reporting month and non-negative whole-number attendance.')
    if (action.submit) {
      requireValue(programme.status === 'Completed', 'Mark the programme Completed before submitting its report.')
      requireValue(value.summary.trim() && value.outcomes.trim() && value.nextSteps.trim(), 'Add a summary, outcomes and next steps before submitting.')
    }
    const status = action.submit ? 'Submitted' : existing?.status === 'Returned' ? 'Returned' : 'Draft'
    const row = { ...value, id: existing?.id || id(), churchId: programme.churchId, departmentId: programme.departmentId, attendance: Number(value.attendance), status, reviewNote: existing?.reviewNote || '', history: [...(existing?.history || []), { action: action.submit ? 'Submitted' : 'Draft saved', actor, at: stamp }] }
    if (existing) next.reports = next.reports.map(item => item.id === row.id ? row : item)
    else next.reports.push(row)
  } else if (action.type === 'review') {
    requireValue(role.review, 'This demo assignment cannot review reports.')
    const report = next.reports.find(row => row.id === action.reportId)
    requireValue(report?.status === 'Submitted', 'Only submitted reports can be reviewed.')
    scope(report)
    requireValue(['Approved', 'Returned'].includes(action.status), 'Choose a valid review outcome.')
    requireValue(action.status !== 'Returned' || action.note?.trim(), 'Explain the changes needed before returning a report.')
    report.status = action.status; report.reviewNote = action.note?.trim() || ''
    report.history.push({ action: action.status, actor, at: stamp })
  } else if (action.type === 'member') {
    requireValue(role.memberWrite, 'This role does not manage membership records.')
    const value = action.value; scope(value)
    const existing = state.members.find(row => row.id === value.id)
    if (value.id) { requireValue(existing, 'Member no longer exists.'); scope(existing) }
    requireValue(churchValid(value.churchId) && departmentValid(value.departmentId) && value.name.trim() && ['Active', 'Inactive'].includes(value.status), 'Enter a name, church, department and status.')
    requireValue(!value.joinedOn || (/^\d{4}-\d{2}-\d{2}$/.test(value.joinedOn) && !Number.isNaN(Date.parse(value.joinedOn))), 'Enter a valid registration date.')
    requireValue(!value.email || /^[^\s@]+@example\.com$/i.test(value.email), 'Use an example.com sample email.')
    const row = { ...value, id: existing?.id || id(), joinedOn: value.joinedOn || existing?.joinedOn || `${session.periodId}-01`, notes: value.notes || '' }
    if (existing) next.members = next.members.map(item => item.id === row.id ? row : item)
    else next.members.push(row)
  } else if (action.type === 'finance') {
    requireValue(role.financeWrite, 'This role does not manage financial records.')
    const value = action.value; scope(value)
    requireValue(churchValid(value.churchId) && ['Income', 'Expense'].includes(value.kind) && Number.isFinite(Number(value.amount)) && Number(value.amount) > 0 && value.category.trim() && /^\d{4}-\d{2}-\d{2}$/.test(value.date), 'Enter a valid church, category, date and positive amount.')
    next.finance.push({ ...value, id: id(), amount: Number(value.amount) })
  } else throw new Error('Unknown demo action.')
  return next
}

export function hydrateDemoState(saved) {
  if (![1, 2, 3, 4, 5].includes(saved?.version) || !['programmes', 'reports', 'members', 'finance'].every(key => Array.isArray(saved[key]))) return initialDemoState
  const adminFields = ['congregations', 'departments', 'officers', 'assignments', 'audit']
  if (saved.version >= 3 && !adminFields.every(key => Array.isArray(saved[key]) && saved[key].every(row => row && typeof row.id === 'string'))) return initialDemoState
  const congregations = saved.version >= 3 ? saved.congregations : initialDemoState.congregations
  const session = { ...initialDemoState.session, ...saved.session }
  session.role = legacyRoles[session.role] || session.role
  if (session.departmentId === 'youth') session.departmentId = 'ay'
  const valid = demoRoles.some(role => role.id === session.role) && congregations.some(church => church.id === session.churchId) && demoDepartments.some(department => department.id === session.departmentId) && demoReportingPeriods.some(period => period.id === session.periodId)
  if (!valid) return initialDemoState
  const result = { ...initialDemoState, ...saved, version: 5, session, profileOverrides: saved.profileOverrides && typeof saved.profileOverrides === 'object' && !Array.isArray(saved.profileOverrides) ? saved.profileOverrides : {}, notificationsRead: Array.isArray(saved.notificationsRead) ? saved.notificationsRead.filter(value => typeof value === 'string') : [] }
  if (saved.version < 3) { for (const key of [...adminFields, 'settings']) result[key] = structuredClone(initialDemoState[key]) }
  if (!result.settings || typeof result.settings.districtLabel !== 'string') result.settings = structuredClone(initialDemoState.settings)
  for (const key of ['programmes', 'reports', 'members', 'finance']) {
    if (!saved[key].every(row => row && typeof row === 'object' && typeof row.id === 'string')) return initialDemoState
    result[key] = saved[key].map(row => ({ ...row, ...(row.departmentId === 'youth' ? { departmentId: 'ay' } : {}) }))
    if (saved.version === 1) result[key].push(...initialDemoState[key].filter(row => !result[key].some(item => item.id === row.id)))
  }
  const clerkFields = ['baptisms', 'transfers', 'attendance', 'clerkReports']
  if (saved.version < 4) Object.assign(result, createClerkFixtures(result.members, result.congregations))
  else if (!clerkFields.every(key => Array.isArray(result[key]) && result[key].every(row => row && typeof row.id === 'string'))) return initialDemoState
  const treasuryFields = ['treasuryEntries', 'treasuryDocuments', 'treasuryReports']
  if (saved.version < 5) Object.assign(result, createTreasuryFixtures(result.congregations))
  else if (!treasuryFields.every(key => Array.isArray(result[key]) && result[key].every(row => row && typeof row.id === 'string'))) return initialDemoState
  return result
}

export function getDemoState() {
  if (typeof window === 'undefined') return initialDemoState
  let raw
  try { raw = window.localStorage.getItem(DEMO_STORAGE_KEY) } catch { return initialDemoState }
  if (raw === rawCache) return stateCache
  rawCache = raw
  try { stateCache = hydrateDemoState(JSON.parse(raw)) } catch { stateCache = initialDemoState }
  return stateCache
}
export function dispatchDemo(action) {
  const next = reduceDemo(getDemoState(), action)
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next))
  window.dispatchEvent(new Event(eventName))
}
function subscribe(listener) {
  const storage = event => { if (event.key === DEMO_STORAGE_KEY || event.key === null) listener() }
  window.addEventListener(eventName, listener); window.addEventListener('storage', storage)
  return () => { window.removeEventListener(eventName, listener); window.removeEventListener('storage', storage) }
}
export function useDemo() { return useSyncExternalStore(subscribe, getDemoState, () => initialDemoState) }
