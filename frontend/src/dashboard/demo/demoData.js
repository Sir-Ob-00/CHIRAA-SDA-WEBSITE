import { demoRoles, isDepartmentRole, isLocalRole, roleFor } from './roleConfig'

export { demoRoles }

export const churchName = (id, state) => id === 'district'
  ? 'District-wide'
  : state?.congregations?.find(church => church.id === id)?.name || 'Unknown congregation'

export const departmentName = (id, state) => state?.departments?.find(department => department.id === id)?.name || 'Unknown department'

export function activeAssignment(session, state = {}) {
  const role = roleFor(session?.role)
  const assignment = state.assignment || state.assignments?.find(item => item.id === session?.assignmentId && item.status === 'Active')
  const officer = session?.officer || state.officers?.find(item => item.id === assignment?.officerId) || null
  const scope = role.scope === 'system'
    ? 'System-wide'
    : isDepartmentRole(role.id)
      ? `${isLocalRole(role.id) ? 'Local' : 'District'} ${departmentName(session.departmentId, state)}${isLocalRole(role.id) ? ` · ${churchName(session.churchId, state)}` : ''}`
      : isLocalRole(role.id)
        ? churchName(session.churchId, state)
        : `${state.settings?.districtLabel || 'District'} · all congregations`
  return {
    role,
    officer,
    assignment,
    scope,
    period: state.reportingPeriods?.find(period => period.id === session?.periodId) || null,
  }
}

export function inDemoScope(session, record) {
  return (!isLocalRole(session.role) || record.churchId === session.churchId)
    && (!isDepartmentRole(session.role) || record.departmentId === session.departmentId)
}

export function scopedDemo(state) {
  const filter = rows => (rows || []).filter(row => inDemoScope(state.session, row))
  const inPeriod = row => (row.month || row.date?.slice(0, 7)) === state.session.periodId
  const role = roleFor(state.session.role)
  return {
    programmes: role.sections.includes('programmes') ? filter(state.programmes).filter(inPeriod) : [],
    reports: role.sections.includes('reports') ? filter(state.reports).filter(inPeriod) : [],
    members: role.sections.includes('members') ? filter(state.members) : [],
    finance: role.sections.includes('finance') ? filter(state.finance).filter(inPeriod) : [],
  }
}

export function canDemoVisit(role, section) {
  return demoRoles.some(item => item.id === role && item.sections.includes(section))
}

export function notificationsFor(state) {
  return state.notifications || []
}
