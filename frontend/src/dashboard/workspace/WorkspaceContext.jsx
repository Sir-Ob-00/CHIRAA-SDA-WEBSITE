import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiRequest, newIdempotencyKey, queryString } from '../../api/client'
import { useAuth } from '../auth/AuthContext'
import { normalizeAuditEntry } from '../demo/auditModel'

/* eslint-disable react-refresh/only-export-components */
const WorkspaceContext = createContext(null)

const emptyWorkspace = {
  session: {},
  profileOverrides: {},
  assignment: null,
  districts: [],
  congregations: [],
  departments: [],
  reportingPeriods: [],
  reportingQuarters: [],
  programmes: [],
  reports: [],
  members: [],
  baptisms: [],
  transfers: [],
  attendance: [],
  clerkReports: [],
  membershipStatistics: [],
  treasuryEntries: [],
  treasuryDocuments: [],
  treasuryReports: [],
  treasurySummaries: [],
  treasuryConsolidation: null,
  officers: [],
  assignments: [],
  audit: [],
  notifications: [],
  contentAssignments: [],
  wcmSections: [],
  wcmPages: [],
  finance: [],
  settings: {},
  dashboard: null,
  actionPending: false,
}

function camelize(value) {
  if (Array.isArray(value)) return value.map(camelize)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    /^(date|joined_on|start|end|starts_on|ends_on)$/.test(key) && typeof item === 'string' ? item.slice(0, 10) : camelize(item),
  ]))
}

async function data(path, options) {
  const first = await apiRequest(path, options);
  if (!Array.isArray(first.data) || !first.meta?.total) return camelize(first.data);
  const rows = [...first.data];
  const size = Number(first.meta.pageSize) || rows.length;
  if (!size) return rows;
  for (let page = Number(first.meta.page || 1) + 1; rows.length < Number(first.meta.total); page++) {
    const nextPath = new URL(path, 'http://workspace.local');
    nextPath.searchParams.set('page', page);
    nextPath.searchParams.set('pageSize', size);
    const next = await apiRequest(nextPath.pathname + nextPath.search, options);
    if (!next.data?.length) break;
    rows.push(...next.data);
  }
  return camelize(rows);
}

export async function loadWorkspace(account, assignment) {
  const [districts, congregations, departments, reportingPeriods, reportingQuarters, workspaceSettings, notifications, contentAssignments] = await Promise.all([
    data('/districts'),
    data(`/congregations${queryString({ districtId: assignment.districtId })}`),
    data('/departments'),
    data('/reporting-periods'),
    data('/reporting-quarters'),
    data('/me/workspace-settings'),
    data('/me/notifications'),
    data('/me/content-assignments'),
  ])
  const activePeriod = account.context.periodId
    || reportingPeriods.find(period => period.status === 'Open')?.id
    || reportingPeriods.find(period => period.id === new Date().toISOString().slice(0, 7))?.id
    || reportingPeriods[reportingPeriods.length - 1]?.id
    || new Date().toISOString().slice(0, 7)
  const session = {
    role: assignment.role,
    assignmentId: assignment.id,
    churchId: assignment.churchId || '',
    departmentId: assignment.departmentId || '',
    districtId: assignment.districtId || '',
    periodId: activePeriod,
    officer: account.officer,
  }
  const role = assignment.role
  const district = assignment.districtId || districts[0]?.id || ''
  const requests = []
  const add = (key, path) => requests.push(data(path).then(value => [key, value]))

  const activeQuarter = `${activePeriod.slice(0, 4)}-Q${Math.ceil(Number(activePeriod.slice(5, 7)) / 3)}`
  add('dashboard', `/dashboard/overview${queryString({ periodId: activePeriod, quarter: activeQuarter })}`)
  add('programmes', `/programmes${queryString({ districtId: district, churchId: assignment.churchId, departmentId: assignment.departmentId, periodId: activePeriod })}`)
  if (['system-admin', 'district-pastor', 'district-clerk', 'local-church-clerk', 'local-department-leader'].includes(role)) {
    add('reports', `/programme-reports${queryString({ churchId: assignment.churchId, departmentId: assignment.departmentId, periodId: activePeriod })}`)
  }

  if (['system-admin', 'local-church-clerk'].includes(role)) {
    add('members', `/members${queryString({ churchId: assignment.churchId })}`)
  }
  if (role === 'local-church-clerk') {
    add('baptisms', `/baptisms?allHistory=true`)
    add('attendance', `/attendance-records?allHistory=true`)
    add('transfers', '/membership-transfers?allHistory=true')
    add('clerkReports', '/clerk-reports')
    add('clerkFigures', `/congregations/${encodeURIComponent(assignment.churchId)}/clerk-figures${queryString({ quarter: activeQuarter })}`)
  }
  if (role === 'district-clerk') {
    add('membershipStatistics', `/membership-statistics${queryString({ quarter: activeQuarter })}`)
    add('clerkReports', `/districts/${encodeURIComponent(district)}/clerk-inbox${queryString({ quarter: activeQuarter })}`)
    add('transfers', '/membership-transfers')
    add('clerkCompilation', `/districts/${encodeURIComponent(district)}/clerk-compilation${queryString({ quarter: activeQuarter })}`)
  }
  if (role === 'district-pastor') {
    add('clerkReports', `/districts/${encodeURIComponent(district)}/pastor-reports${queryString({ quarter: activeQuarter,periodId:activePeriod })}`)
    add('reportingStatus', `/districts/${encodeURIComponent(district)}/reporting-status${queryString({ periodId: activePeriod, quarter: activeQuarter })}`)
    add('activity', `/districts/${encodeURIComponent(district)}/activity${queryString({periodId:activePeriod})}`)
  }
  if (role === 'local-treasurer') {
    add('treasuryEntries', `/treasury/entries${queryString({ periodId: activePeriod })}`)
    add('treasuryDocuments', `/treasury/documents${queryString({ periodId: activePeriod })}`)
    add('treasuryFigures', `/treasury/figures${queryString({ churchId: assignment.churchId, periodId: activePeriod })}`)
    add('treasuryReports', '/treasury/reports')
  }
  if (role === 'district-treasury') {
    add('treasuryReports', `/districts/${encodeURIComponent(district)}/treasury-inbox${queryString({ periodId: activePeriod })}`)
    add('treasurySummaries', `/districts/${encodeURIComponent(district)}/treasury-summaries${queryString({ periodId: activePeriod })}`)
    add('treasuryConsolidation', `/districts/${encodeURIComponent(district)}/treasury-consolidation${queryString({ periodId: activePeriod })}`)
  }
  if (role === 'system-admin') {
    add('officers', '/officers')
    add('contentAssignments', '/content-assignments')
    add('assignments', '/role-assignments')
    add('audit', '/audit-events')
    add('finance', `/finance/entries${queryString({ churchId: assignment.churchId, periodId: activePeriod })}`)
  }
  if (role === 'system-admin' || contentAssignments.length) {
    add('wcmSections', '/wcm/sections')
    add('wcmPages', '/wcm/pages')
  }
  if (role === 'local-department-leader' || role === 'district-department-leader') {
    add('departmentOverview', `/departments/${encodeURIComponent(assignment.departmentId)}/overview${queryString({ churchId: assignment.churchId, periodId: activePeriod })}`)
    add('departmentAttendance', `/departments/${encodeURIComponent(assignment.departmentId)}/attendance-summary${queryString({ churchId: assignment.churchId, periodId: activePeriod })}`)
    if (role === 'district-department-leader') {
      add('reports', `/departments/${encodeURIComponent(assignment.departmentId)}/report-inbox${queryString({ periodId: activePeriod })}`)
    }
  }
  if (role === 'system-admin') add('financeSummary', `/finance/summary${queryString({ churchId: assignment.churchId, periodId: activePeriod })}`)

  const loaded = await Promise.all(requests)
  const result = {
    ...emptyWorkspace,
    session,
    assignment,
    assignments: account.assignments,
    officers: [account.officer],
    districts,
    congregations,
    departments,
    reportingPeriods,
    reportingQuarters,
    notifications,
    contentAssignments,
    settings: workspaceSettings,
  }
  for (const [key, value] of loaded) {
    if (key === 'clerkCompilation') result.clerkCompilation = value
    else if (key === 'treasuryConsolidation') result.treasuryConsolidation = value
    else if (key === 'dashboard') result.dashboard = value
    else if (key === 'treasuryFigures') result.treasuryFigures = value
    else if (key === 'reportingStatus') result.reportingStatus = value
    else if (key === 'activity') result.activity = value
    else if (key === 'departmentOverview') result.departmentOverview = value
    else if (key === 'departmentAttendance') result.departmentAttendance = value
    else if (key === 'financeSummary') result.financeSummary = value
    else result[key] = value || []
  }
  if (role === 'district-pastor' && result.clerkReports?.clerkReports) {
    const pastorReports = result.clerkReports
    result.clerkReports = pastorReports.clerkReports
    result.treasuryReports = pastorReports.treasuryReports || []
  }
  result.programmes = result.programmes.map(row => ({ ...row, churchId: row.scope === 'district' ? 'district' : row.churchId }));
  result.reports = result.reports.map(row => ({ ...row, churchId: row.churchId || 'district' }));
  result.audit = result.audit.map(row => normalizeAuditEntry(row, result.officers));
  return result
}

export async function persist(action, workspace, refresh) {
  const { session } = workspace
  const idempotent = headers => ({ ...headers, 'Idempotency-Key': newIdempotencyKey() })
  let outcome = true
  const saveReport = async (type, value, submit, id) => {
    const isClerk = type === 'clerk'
    const collection = isClerk ? '/clerk-reports' : '/treasury/reports'
    const payload = isClerk
      ? { churchId: value.churchId, quarter: value.quarter, figures: Object.fromEntries(Object.entries(value.figures).map(([key, count]) => [key, Number(count)])), narrative: value.narrative, responseNote: value.responseNote }
      : { churchId: value.churchId, periodId: value.periodId, summary: value.summary, responseNote: value.responseNote }
    let report
    const current = (isClerk ? workspace.clerkReports : workspace.treasuryReports).find(row => row.id === id)
    if (current) {
      const response = await apiRequest(`${collection}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: payload,
        headers: { 'If-Match': `"rev-${current?.revision || 1}"` },
      })
      report = camelize(response.data)
    } else {
      const response = await apiRequest(collection, { method: 'POST', body: payload, headers: idempotent({}) })
      report = camelize(response.data)
    }
    if (submit) {
      const responseNote = value.responseNote?.trim()
      const response = await apiRequest(`${collection}/${encodeURIComponent(report.id)}/submit`, {
        method: 'POST',
        body: responseNote ? { responseNote } : {},
        headers: idempotent({}),
      })
      report = camelize(response.data)
    }
    return report
  }

  switch (action.type) {
    case 'session': {
      const requested = action.value || {}
      const assignment = accountAssignment(workspace, requested)
      if (!assignment) throw new Error('You do not have that active role assignment.')
      await apiRequest('/me/context', {
        method: 'PATCH',
        body: { assignmentId: assignment.id, periodId: requested.periodId || session.periodId },
      })
      break
    }
    case 'profile':
      await apiRequest('/me', { method: 'PATCH', body: { name: action.value.name } })
      break
    case 'notification-read':
      if (action.all) await apiRequest('/me/notifications/read-all', { method: 'POST', body: {} })
      else await apiRequest(`/me/notifications/${encodeURIComponent(action.notificationId)}`, { method: 'PATCH', body: { read: true } })
      break
    case 'member': {
      const { id, revision, ...value } = action.value
      const payload = {
        ...value,
        churchId: value.churchId || session.churchId,
        departmentId: Object.hasOwn(value, 'departmentId') ? value.departmentId : session.departmentId || null,
        name: value.name, email: value.email, status: value.status, joinedOn: value.joinedOn, notes: value.notes,
      }
      const response = id
        ? await apiRequest(`/members/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload, headers: { 'If-Match': `"rev-${revision || 1}"` } })
        : await apiRequest('/members', { method: 'POST', body: payload })
      outcome = camelize(response.data)
      break
    }
    case 'clerk.baptism': {
      const response = await apiRequest('/baptisms', { method: 'POST', body: action.value })
      outcome = camelize(response.data)
      break
    }
    case 'clerk.attendance': {
      const value = action.value
      const response = await apiRequest('/attendance-records', {
        method: 'POST',
        body: { ...value, adults: Number(value.adults), children: Number(value.children), visitors: Number(value.visitors) },
      })
      outcome = camelize(response.data)
      break
    }
    case 'clerk.report.save':
      outcome = await saveReport('clerk', action.value, action.submit, action.id || action.value.id)
      break
    case 'clerk.report.review': {
      const response = await apiRequest(`/clerk-reports/${encodeURIComponent(action.reportId)}/review`, {
        method: 'POST',
        body: { outcome: action.outcome, note: action.note },
        headers: idempotent({}),
      })
      outcome = camelize(response.data)
      break
    }
    case 'treasury.entry.save': {
      const response = await apiRequest('/treasury/entries', {
        method: 'POST',
        body: { ...action.value, amount: String(action.value.amount), currency: 'GHS', periodId: session.periodId },
        headers: idempotent({}),
      })
      outcome = camelize(response.data)
      break
    }
    case 'treasury.report.save':
      outcome = await saveReport('treasury', action.value, action.submit, action.id || action.value.id)
      break
    case 'treasury.report.review': {
      const response = await apiRequest(`/treasury/reports/${encodeURIComponent(action.reportId)}/review`, {
        method: 'POST',
        body: { outcome: action.outcome, note: action.note },
        headers: idempotent({}),
      })
      outcome = camelize(response.data)
      break
    }
    case 'programme': {
      const value = action.value
      const payload = {
        scope: value.churchId === 'district' ? 'district' : 'congregation',
        districtId: session.districtId,
        churchId: value.churchId === 'district' ? null : value.churchId || session.churchId || null,
        departmentId: value.departmentId || session.departmentId,
        title: value.title, date: value.date, status: value.status,
        description: value.description || '', expectedAttendance: Number(value.expectedAttendance),
      }
      if (value.id) await apiRequest(`/programmes/${encodeURIComponent(value.id)}`, { method: 'PATCH', body: payload, headers: { 'If-Match': `"rev-${value.revision || 1}"` } })
      else await apiRequest('/programmes', { method: 'POST', body: payload })
      break
    }
    case 'report': {
      const value = action.value
      const payload = {
        programmeId: value.programmeId, month: value.month,
        attendance: Number(value.attendance), summary: value.summary,
        outcomes: value.outcomes, challenges: value.challenges || '', nextSteps: value.nextSteps,
      }
      let report
      if (value.id) {
        report = await data(`/programme-reports/${encodeURIComponent(value.id)}`)
        await apiRequest(`/programme-reports/${encodeURIComponent(value.id)}`, { method: 'PATCH', body: payload, headers: { 'If-Match': `"rev-${report.revision || 1}"` } })
      } else {
        const response = await apiRequest('/programme-reports', { method: 'POST', body: payload, headers: idempotent({}) })
        report = camelize(response.data)
      }
      if (action.submit) await apiRequest(`/programme-reports/${encodeURIComponent(report.id || value.id)}/submit`, { method: 'POST', body: {}, headers: idempotent({}) })
      break
    }
    case 'review':
      await apiRequest(`/programme-reports/${encodeURIComponent(action.reportId)}/review`, {
        method: 'POST',
        body: { outcome: action.status === 'Approved' ? 'approve' : 'return', note: action.note },
        headers: idempotent({}),
      })
      break
    case 'finance': {
      const value = action.value
      await apiRequest('/finance/entries', {
        method: 'POST',
        body: { churchId: value.churchId, kind: value.kind, category: value.category, amount: String(value.amount), date: value.date, note: value.note },
        headers: idempotent({}),
      })
      break
    }
    case 'congregation.save': {
      const value = action.value
      const payload = Object.fromEntries(['name', 'code', 'location', 'address', 'email', 'notes', 'status']
        .filter(key => value[key] !== undefined)
        .map(key => [key, value[key] ?? '']))
      payload.meetingTimes = typeof value.meetingTimes === 'string' ? value.meetingTimes.split(/\r?\n/).filter(Boolean) : value.meetingTimes ?? []
      let response;
      if (value.id) response = await apiRequest(`/congregations/${encodeURIComponent(value.id)}`, { method: 'PATCH', body: payload, headers: { 'If-Match': `"rev-${value.revision || 1}"` } })
      else response = await apiRequest('/congregations', { method: 'POST', body: { ...payload, districtId: session.districtId || workspace.districts[0]?.id } })
      outcome = camelize(response.data);
      break
    }
    case 'department.create':
    case 'department.update': {
      const { name, fullName, notes, color } = action.value
      const editing = action.type === 'department.update'
      const response = await apiRequest(editing ? `/departments/${encodeURIComponent(action.value.id)}` : '/departments', { method: editing ? 'PATCH' : 'POST', body: { name, fullName, notes, color }, ...(editing ? { headers: { 'If-Match': `"rev-${action.value.revision || 1}"` } } : {}) })
      outcome = camelize(response.data)
      break
    }
    case 'officer.save': {
      const { id } = action.value
      const value = Object.fromEntries(['name', 'email', 'status', 'congregationId', 'notes', ...(!id ? ['password'] : [])]
        .filter(key => action.value[key] !== undefined)
        .map(key => [key, action.value[key] ?? '']))
      let response;
      if (id) response = await apiRequest(`/officers/${encodeURIComponent(id)}`, { method: 'PATCH', body: value, headers: { 'If-Match': `"rev-${action.value.revision || 1}"` } })
      else response = await apiRequest('/officers', { method: 'POST', body: value })
      outcome = camelize(response.data);
      break
    }
    case 'content.grant':
      await apiRequest('/content-assignments', { method: 'POST', body: action.value });
      break;
    case 'content.revoke':
      await apiRequest(`/content-assignments/${encodeURIComponent(action.grantId)}/revoke`, { method: 'POST', body: { reason: action.reason } });
      break;
    case 'assignment.assign':
      await apiRequest('/role-assignments', { method: 'POST', body: action.value })
      break
    case 'assignment.update': {
      const { role, districtId, churchId, departmentId } = action.value
      const response = await apiRequest(`/role-assignments/${encodeURIComponent(action.assignmentId)}`, { method: 'PATCH', body: { role, districtId, churchId, departmentId }, headers: { 'If-Match': `"rev-${action.revision || 1}"` } })
      outcome = camelize(response.data)
      break
    }
    case 'assignment.revoke':
      await apiRequest(`/role-assignments/${encodeURIComponent(action.assignmentId)}/revoke`, { method: 'POST', body: { reason: action.reason } })
      break
    case 'period.create':
    case 'period.update': {
      const editing = action.type === 'period.update'
      const response = await apiRequest(editing ? `/reporting-periods/${encodeURIComponent(action.value.id)}` : '/reporting-periods', { method: editing ? 'PATCH' : 'POST', body: editing ? { status: action.value.status } : action.value })
      outcome = camelize(response.data)
      break
    }
    case 'settings.save':
      await apiRequest('/settings', { method: 'PATCH', body: { districtLabel: action.value.districtLabel, supportEmail: action.value.supportEmail, showReminders: !!action.value.showReminders } })
      break
    default:
      throw new Error(`Unsupported action: ${action.type}`)
  }
  await refresh()
  return outcome
}

function accountAssignment(workspace, requested) {
  return workspace.assignments.find(item => item.role === requested.role
    && (!requested.churchId || item.churchId === requested.churchId)
    && (!requested.departmentId || item.departmentId === requested.departmentId)
    && (!requested.assignmentId || item.id === requested.assignmentId))
}

export function WorkspaceProvider({ children }) {
  const { account, assignment, status: authStatus, updateContext, updateProfile, refresh: refreshAccount } = useAuth()
  const [state, setState] = useState(emptyWorkspace)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const refresh = useCallback(async ({ background = false } = {}) => {
    if (!account || !assignment) return
    if (!background) { setStatus('loading'); setError('') }
    try {
      const next = await loadWorkspace(account, assignment)
      setState(next)
      setStatus('ready')
    } catch (cause) {
      if (!background) { setError(cause.message); setStatus('error') }
      throw cause
    }
  }, [account, assignment])

  useEffect(() => {
    if (authStatus === 'authenticated' && assignment) refresh().catch(() => {})
    else if (authStatus === 'unauthenticated') {
      setState(emptyWorkspace)
      setStatus('idle')
      setError('')
    }
  }, [authStatus, assignment, refresh])

  useEffect(()=>{
    if(authStatus!=='authenticated' || !assignment || status!=='ready')return
    const controller=new AbortController()
    let pending=false
    const update=async()=>{
      if(pending || document.visibilityState==='hidden')return
      pending=true
      try {
        const notifications=await data('/me/notifications',{signal:controller.signal})
        if(!controller.signal.aborted)setState(current=>({...current,notifications,notificationRefreshError:''}))
      } catch {
        if(!controller.signal.aborted)setState(current=>({...current,notificationRefreshError:'Notifications could not refresh. Your existing updates are still available.'}))
      } finally {pending=false}
    }
    const timer=setInterval(update,20000)
    window.addEventListener('focus',update)
    document.addEventListener('visibilitychange',update)
    return()=>{controller.abort();clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update)}
  },[authStatus,assignment,status])

  const dispatch = useCallback(async action => {
    setState(current => ({ ...current, actionPending: true }))
    setError('')
    try {
      let outcome = true
      if (action.type === 'session') {
        const requested = action.value || {}
        const target = account?.assignments.find(item => item.role === requested.role
          && (!requested.churchId || item.churchId === requested.churchId)
          && (!requested.departmentId || item.departmentId === requested.departmentId)
          && (!requested.assignmentId || item.id === requested.assignmentId))
        if (!target) throw new Error('You do not have that active role assignment.')
        await updateContext(target.id, requested.periodId || state.session.periodId)
      } else if (action.type === 'profile') {
        const updated = await updateProfile(action.value.name)
        outcome = updated.officer
        setState(current => ({ ...current, session: { ...current.session, officer: updated.officer } }))
      } else if (action.type === 'assignment.update' && account.assignments.some(row => row.id === action.assignmentId)) {
        outcome = await persist(action, state, async () => {})
        await refreshAccount()
      } else {
        outcome = await persist(action, state, refresh)
      }
      setState(current => ({ ...current, actionPending: false }))
      return outcome
    } catch (cause) {
      setError(cause.message)
      setState(current => ({ ...current, actionPending: false }))
      return false
    }
  }, [account, state, refresh, updateContext, updateProfile, refreshAccount])

  useEffect(() => bindWorkspaceDispatch(dispatch), [dispatch])

  const value = useMemo(() => ({ state, status, error, refresh, dispatch }), [state, status, error, refresh, dispatch])
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('useWorkspace must be used within WorkspaceProvider.')
  return value
}

export function useWorkspaceState() {
  return useWorkspace().state
}

let activeDispatch = null

function bindWorkspaceDispatch(dispatch) {
  activeDispatch = dispatch
  return () => {
    if (activeDispatch === dispatch) activeDispatch = null
  }
}

export function dispatchWorkspaceAction(action) {
  if (!activeDispatch) return Promise.resolve(false)
  return activeDispatch(action)
}

export async function fetchWorkspaceResource(path, options) {
  return data(path, options)
}
