import { demoRoles, isDepartmentRole, isLocalRole, roleFor, roleScopeLabel } from './roleConfig'

export const SAMPLE_DISTRICT_ID = 'chiraa-district'
export const DUAL_ROLE_OFFICER_ID = 'local-church-clerk:cedar:all'
export const adminActions = ['congregation.save', 'officer.save', 'assignment.assign', 'assignment.revoke', 'settings.save']
export const officerName = (state, officer) => state.profileOverrides?.[officer?.id]?.name || officer?.name || 'Unknown officer'

export function createAdminFixtures(churches, departments, oldOfficers) {
  const replacedOfficer = 'district-department-leader:district:ay'
  const officers = oldOfficers.filter(officer => officer.id !== replacedOfficer).map((officer, index) => ({
    id: officer.id, name: officer.id === DUAL_ROLE_OFFICER_ID ? 'Sample Ama Mensah' : `Sample Officer ${String(index + 1).padStart(2, '0')}`,
    email: officer.id === DUAL_ROLE_OFFICER_ID ? 'ama.mensah@example.com' : `officer${index + 1}@example.com`,
    status: 'Active', congregationId: officer.churchId || '', notes: 'Fictional account for frontend demonstrations only.',
  }))
  const assignments = oldOfficers.map(officer => ({
    id: `assignment:${officer.id}`, officerId: officer.id === replacedOfficer ? DUAL_ROLE_OFFICER_ID : officer.id,
    role: officer.role, districtId: roleFor(officer.role).scope === 'system' ? null : SAMPLE_DISTRICT_ID,
    churchId: officer.churchId, departmentId: officer.departmentId, status: 'Active',
    assignedAt: '2026-12-01T09:00:00Z', revokedAt: null, revokeReason: '',
  }))
  return {
    congregations: churches.map((church, index) => ({ ...church, code: `DEMO-${String(index + 1).padStart(3, '0')}`, address: `${church.location}, fictional district`, email: `congregation${index + 1}@example.com`, meetingTimes: 'Sabbath School 9:00 AM; Divine Service 11:00 AM', status: 'Active', notes: 'Sample congregation, not a real church record.' })),
    departments: departments.map(department => ({ ...department, fullName: department.fullName || department.name, description: `Fictional ${department.fullName || department.name} programmes and officer assignments.` })),
    officers, assignments,
    audit: [
      { id: 'audit-dual-role', at: '2026-12-02T10:00:00Z', actor: 'Sample System Administrator', action: 'Role assigned', entityType: 'Officer', entityId: DUAL_ROLE_OFFICER_ID, summary: 'Sample Ama Mensah assigned District Department Leader — District AY, alongside Local Church Clerk at Cedar Grove SDA.', changes: [{ field: 'Role', before: 'Not assigned', after: 'District Department Leader · District AY' }] },
      { id: 'audit-accounts', at: '2026-12-01T09:00:00Z', actor: 'Sample System Administrator', action: 'Sample accounts prepared', entityType: 'System', entityId: 'demo', summary: 'Fictional officers and scoped assignments prepared for the frontend demo.', changes: [] },
      { id: 'audit-congregations', at: '2026-12-01T08:00:00Z', actor: 'Sample System Administrator', action: 'Sample directory prepared', entityType: 'System', entityId: 'demo', summary: `${churches.length} fictional congregations and ${departments.length} departments added to the sample directory.`, changes: [] },
    ],
    settings: { districtLabel: 'Chiraa District', supportEmail: 'demo.support@example.com', showReminders: true },
  }
}

export function assignmentScope(assignment) {
  return roleScopeLabel(assignment.role)
}

export function assignmentScopeDetails(assignment, state) {
  const scope = roleFor(assignment.role).scope
  const church = state.congregations.find(item => item.id === assignment.churchId)?.name || 'Unknown congregation'
  const department = state.departments.find(item => item.id === assignment.departmentId)?.name || 'Unknown department'
  if (scope === 'system') return ''
  if (scope === 'district-department') return department
  if (scope === 'local-department') return `${church} · ${department}`
  return scope === 'church' ? church : ''
}

export function reduceAdmin(state, action) {
  if (state.session.role !== 'system-admin') throw new Error('Switch Demo role to System Administrator for this sample interaction.')
  const next = structuredClone(state)
  const requireValue = (condition, message) => { if (!condition) throw new Error(message) }
  const stamp = action.at || new Date().toISOString()
  const id = () => action.id || crypto.randomUUID()
  const congregationExists = value => state.congregations.some(item => item.id === value)
  const sampleEmail = value => /^[^\s@]+@example\.com$/i.test(value)
  const log = (label, type, entityId, summary, before, after) => {
    const systemAssignment = state.assignments.find(item => item.role === 'system-admin' && item.status === 'Active')
    const actor = state.officers.find(item => item.id === systemAssignment?.officerId)
    const keys = new Set([...Object.keys(before), ...Object.keys(after)])
    const changes = [...keys].filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key])).map(field => ({ field, before: String(before[field] ?? 'Not set'), after: String(after[field] ?? 'Not set') }))
    next.audit.unshift({ id: crypto.randomUUID(), at: stamp, actor: actor ? officerName(state, actor) : 'System Administrator demo preview', action: label, entityType: type, entityId, summary, changes })
  }
  if (action.type === 'congregation.save') {
    const value = action.value
    const existing = state.congregations.find(item => item.id === value.id)
    if (value.id) requireValue(existing, 'This sample congregation no longer exists.')
    requireValue(value.name.trim() && value.code.trim() && value.location.trim(), 'Enter a name, code and location.')
    requireValue(['Active', 'Inactive'].includes(value.status), 'Choose a valid congregation status.')
    requireValue(!value.email || sampleEmail(value.email.trim()), 'Use an example.com email address for this demo.')
    requireValue(!state.congregations.some(item => item.id !== value.id && (item.code.toLowerCase() === value.code.trim().toLowerCase() || item.name.toLowerCase() === value.name.trim().toLowerCase())), 'A sample congregation already uses that name or code.')
    const row = { id: existing?.id || id(), name: value.name.trim(), code: value.code.trim(), location: value.location.trim(), address: value.address.trim(), email: value.email.trim(), meetingTimes: value.meetingTimes.trim(), status: value.status, notes: value.notes.trim() }
    if (existing) next.congregations = next.congregations.map(item => item.id === row.id ? row : item)
    else next.congregations.push(row)
    log(existing ? 'Congregation edited' : 'Congregation added', 'Congregation', row.id, `${row.name} ${existing ? 'updated' : 'added'} in the sample directory.`, existing || {}, row)
  } else if (action.type === 'officer.save') {
    const value = action.value
    const existing = state.officers.find(item => item.id === value.id)
    if (value.id) requireValue(existing, 'This sample officer no longer exists.')
    requireValue(value.name.trim() && sampleEmail(value.email.trim()), 'Enter a fictional name and an example.com email address.')
    requireValue(['Active', 'Suspended'].includes(value.status), 'Choose a valid sample account status.')
    requireValue(!value.congregationId || congregationExists(value.congregationId), 'Choose a sample congregation.')
    requireValue(!state.officers.some(item => item.id !== value.id && item.email.toLowerCase() === value.email.trim().toLowerCase()), 'A sample account already uses that email.')
    const row = { id: existing?.id || id(), name: value.name.trim(), email: value.email.trim(), status: value.status, congregationId: value.congregationId, notes: value.notes.trim() }
    if (existing) next.officers = next.officers.map(item => item.id === row.id ? row : item)
    else next.officers.push(row)
    delete next.profileOverrides[row.id]
    log(existing ? 'Sample account edited' : 'Sample account added', 'Officer', row.id, `${row.name}: sample account ${existing ? 'updated' : 'created'}. No real account or invitation was created.`, existing || {}, row)
  } else if (action.type === 'assignment.assign') {
    const value = action.value
    const officer = state.officers.find(item => item.id === value.officerId)
    const role = demoRoles.find(item => item.id === value.role)
    requireValue(officer?.status === 'Active', 'Choose an active sample officer account.')
    requireValue(role, 'Choose a valid demo role.')
    if (role.scope !== 'system') requireValue(value.districtId === SAMPLE_DISTRICT_ID, 'Choose the sample Chiraa district.')
    if (isLocalRole(role.id)) requireValue(congregationExists(value.churchId), 'Choose a congregation for this local role.')
    if (isDepartmentRole(role.id)) requireValue(state.departments.some(item => item.id === value.departmentId), 'Choose a department for this role.')
    const row = { id: id(), officerId: officer.id, role: role.id, districtId: role.scope === 'system' ? null : SAMPLE_DISTRICT_ID, churchId: isLocalRole(role.id) ? value.churchId : null, departmentId: isDepartmentRole(role.id) ? value.departmentId : null, status: 'Active', assignedAt: stamp, revokedAt: null, revokeReason: '' }
    requireValue(!state.assignments.some(item => item.status === 'Active' && ['officerId', 'role', 'districtId', 'churchId', 'departmentId'].every(key => item[key] === row[key])), 'This officer already has that active role in the selected scope.')
    next.assignments.push(row)
    log('Role assigned', 'Officer', officer.id, `${officerName(state, officer)} assigned ${role.name} · ${assignmentScope(row, state)}.`, {}, { role: role.name, scope: assignmentScope(row, state), status: 'Active' })
  } else if (action.type === 'assignment.revoke') {
    const row = next.assignments.find(item => item.id === action.assignmentId)
    requireValue(row?.status === 'Active', 'Choose an active assignment to revoke.')
    requireValue(action.reason?.trim(), 'Enter a reason for this sample revocation.')
    const before = { role: roleFor(row.role).name, scope: assignmentScope(row, state), status: row.status }
    row.status = 'Revoked'; row.revokedAt = stamp; row.revokeReason = action.reason.trim()
    const officer = state.officers.find(item => item.id === row.officerId)
    log('Role revoked', 'Officer', row.officerId, `${officerName(state, officer)}: ${roleFor(row.role).name} · ${assignmentScope(row, state)} revoked. Reason: ${row.revokeReason}`, before, { ...before, status: 'Revoked', reason: row.revokeReason })
  } else if (action.type === 'settings.save') {
    requireValue(action.value.districtLabel.trim() && sampleEmail(action.value.supportEmail.trim()), 'Enter a district label and an example.com support email.')
    next.settings = { districtLabel: action.value.districtLabel.trim(), supportEmail: action.value.supportEmail.trim(), showReminders: !!action.value.showReminders }
    log('Demo settings edited', 'System', 'settings', 'Browser-local demo settings updated.', state.settings, next.settings)
  } else throw new Error('Unknown administrator demo action.')
  return next
}

export function assignmentLabel(assignment, state) {
  const department = state.departments.find(item => item.id === assignment.departmentId)?.name
  return isDepartmentRole(assignment.role) ? `${isLocalRole(assignment.role) ? 'Local' : 'District'} ${department} Leader` : roleFor(assignment.role).name
}

