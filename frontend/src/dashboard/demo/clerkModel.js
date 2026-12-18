export const clerkQuarters = [
  { id: '2026-Q3', label: 'Q3 2026 · Jul–Sep', start: '2026-07-01', end: '2026-09-30', periodId: '2026-09' },
  { id: '2026-Q4', label: 'Q4 2026 · Oct–Dec', start: '2026-10-01', end: '2026-12-31', periodId: '2026-12' },
  { id: '2027-Q1', label: 'Q1 2027 · Jan–Mar', start: '2027-01-01', end: '2027-03-31', periodId: '2027-01' },
]
export const quarterForPeriod = period => `${period.slice(0, 4)}-Q${Math.ceil(Number(period.slice(5, 7)) / 3)}`
export const quarterLabel = id => clerkQuarters.find(quarter => quarter.id === id)?.label || id
export const isClerkRole = role => ['local-church-clerk', 'district-clerk'].includes(role)
export const transferStatuses = ['Recorded', 'In progress', 'Completed', 'Withdrawn']
export const clerkActions = ['clerk.baptism', 'clerk.attendance', 'clerk.report.save', 'clerk.report.review']
export const figureLabels = {
  openingMembers: 'Registered members at quarter start', registeredMembers: 'Registered members at quarter end',
  activeMembers: 'Active registered members', inactiveMembers: 'Inactive registered members', baptisms: 'Baptisms recorded',
  transfersIn: 'Incoming transfer records', transfersOut: 'Outgoing transfer records', attendanceSessions: 'Recorded services', attendanceTotal: 'Attendance across recorded services',
}
export const averageAttendance = figures => figures.attendanceSessions ? Math.round(figures.attendanceTotal / figures.attendanceSessions * 10) / 10 : 0
export function districtReportView(report) {
  if (!report) return report
  return { ...report, ...(report.submittedSnapshot || {}), history: (Array.isArray(report.history)?report.history:[]).filter(entry => !['Draft saved', 'Draft prepared'].includes(entry.action)) }
}
const inQuarter = (date, quarter) => date >= quarter.start && date <= quarter.end
export function congregationFigures(state, churchId, quarterId) {
  const configured = state.reportingQuarters?.find(item => item.id === quarterId)
  const match = /^(\d{4})-Q([1-4])$/.exec(quarterId)
  const quarter = configured && (configured.startsOn || configured.start) && (configured.endsOn || configured.end)
    ? { start: (configured.startsOn || configured.start || '').slice(0, 10), end: (configured.endsOn || configured.end || '').slice(0, 10) }
    : clerkQuarters.find(item => item.id === quarterId) || (match ? {
      start: new Date(Date.UTC(Number(match[1]), (Number(match[2]) - 1) * 3, 1)).toISOString().slice(0, 10),
      end: new Date(Date.UTC(Number(match[1]), Number(match[2]) * 3, 0)).toISOString().slice(0, 10),
    } : null)
  if (!quarter) throw new Error('Choose a sample reporting quarter.')
  const members = state.members.filter(member => member.registrationState !== 'Draft' && !member.archivedAt && member.churchId === churchId && (member.joinedOn || '2025-01-01') <= quarter.end)
  const attendance = state.attendance.filter(row => row.churchId === churchId && inQuarter(row.date, quarter))
  const transfers = state.transfers.filter(row => inQuarter(row.date, quarter) && row.status !== 'Withdrawn')
  return {
    openingMembers: members.filter(member => (member.joinedOn || '2025-01-01') < quarter.start).length,
    registeredMembers: members.length, activeMembers: members.filter(member => member.status === 'Active').length,
    inactiveMembers: members.filter(member => member.status === 'Inactive').length,
    baptisms: state.baptisms.filter(row => row.churchId === churchId && inQuarter(row.date, quarter)).length,
    transfersIn: transfers.filter(row => row.toChurchId === churchId).length, transfersOut: transfers.filter(row => row.fromChurchId === churchId).length,
    attendanceSessions: attendance.length, attendanceTotal: attendance.reduce((sum, row) => sum + row.adults + row.children + row.visitors, 0),
  }
}
export function compiledDistrictReport(state, quarterId) {
  const rows = state.congregations.map(church => ({
    church, report: districtReportView(state.clerkReports.find(report => report.churchId === church.id && report.quarter === quarterId)),
  }))
  const included = rows.filter(row => row.report?.status === 'Received')
  const totals = Object.fromEntries(Object.keys(figureLabels).map(key => [key, included.reduce((sum, row) => sum + row.report.figures[key], 0)]))
  return { rows, included, totals, average: averageAttendance(totals) }
}

export function createClerkFixtures(members, congregations) {
  const baptisms = [{ id: 'b-cedar', churchId: 'cedar', memberId: 'm1', date: '2026-10-10', notes: 'Fictional baptism record.' }, { id: 'b-river', churchId: 'river', memberId: 'm5', date: '2026-11-07', notes: 'Fictional baptism record.' }, { id: 'b-hill', churchId: 'hill', memberId: 'm9', date: '2026-10-24', notes: 'Fictional baptism record.' }].filter(row => members.some(member => member.id === row.memberId && member.churchId === row.churchId))
  const enriched = members.map(member => ({ ...member, joinedOn: member.joinedOn || baptisms.find(row => row.memberId === member.id)?.date || '2025-01-01', notes: member.notes || 'Fictional membership register entry.' }))
  const transfers = [
    { id: 'tr1', memberName: 'Demo Member 002', memberId: 'm2', fromChurchId: 'cedar', toChurchId: 'river', fromLabel: '', toLabel: '', date: '2026-10-18', status: 'In progress', notes: 'Fictional shared record; no approval procedure is implied.' },
    { id: 'tr2', memberName: 'Sample Incoming Member', memberId: '', fromChurchId: null, toChurchId: 'cedar', fromLabel: 'Sample Valley congregation (external)', toLabel: '', date: '2026-11-14', status: 'Recorded', notes: 'Sample incoming transfer enquiry.' },
    { id: 'tr3', memberName: 'Demo Member 006', memberId: 'm6', fromChurchId: 'river', toChurchId: 'hill', fromLabel: '', toLabel: '', date: '2026-12-01', status: 'Completed', notes: 'Illustrative status only; the member register is maintained separately.' },
    { id: 'tr4', memberName: 'Demo Member 003', memberId: 'm3', fromChurchId: 'cedar', toChurchId: null, fromLabel: '', toLabel: 'Sample Lakeside congregation (external)', date: '2026-11-22', status: 'Withdrawn', notes: 'Sample withdrawn record.' },
  ]
  const attendance = congregations.flatMap((church, index) => [
    { id: `at-${church.id}-1`, churchId: church.id, date: '2026-10-10', service: 'Sabbath School', adults: 12 + index * 3, children: 5, visitors: 2, notes: 'Fictional headcount.' },
    { id: `at-${church.id}-2`, churchId: church.id, date: '2026-11-14', service: 'Divine Service', adults: 18 + index * 3, children: 6, visitors: 3, notes: 'Fictional headcount.' },
  ])
  const state = { members: enriched, baptisms, transfers, attendance }
  const clerkReports = congregations.map(church => {
    const status = church.id === 'river' ? 'Submitted' : church.id === 'hill' ? 'Received' : 'Draft'
    return { id: `clerk-${church.id}-2026-q4`, churchId: church.id, quarter: '2026-Q4', status, figures: congregationFigures(state, church.id, '2026-Q4'), narrative: `Sample quarterly membership and attendance summary for ${church.name}.`, correctionNote: '', responseNote: '', submissionCount: status === 'Draft' ? 0 : 1, history: [{ action: status === 'Draft' ? 'Draft prepared' : 'Quarterly report submitted', actor: 'Sample Local Church Clerk', at: '2026-12-06T10:00:00Z', note: '' }, ...(status === 'Received' ? [{ action: 'Report received', actor: 'Sample District Clerk', at: '2026-12-07T09:00:00Z', note: 'Sample report acknowledged for the compiled preview.' }] : [])] }
  })
  clerkReports.push({ id: 'clerk-cedar-2026-q3', churchId: 'cedar', quarter: '2026-Q3', status: 'Received', figures: congregationFigures(state, 'cedar', '2026-Q3'), narrative: 'Fictional previous-quarter report.', correctionNote: '', responseNote: '', submissionCount: 1, history: [{ action: 'Report received', actor: 'Sample District Clerk', at: '2026-09-30T09:00:00Z', note: 'Historical sample.' }] })
  for (const report of clerkReports) if (report.status !== 'Draft') report.submittedSnapshot = { figures: { ...report.figures }, narrative: report.narrative, responseNote: report.responseNote }
  return { members: enriched, baptisms, transfers, attendance, clerkReports }
}

export function reduceClerk(state, action) {
  const next = structuredClone(state)
  const requireValue = (condition, message) => { if (!condition) throw new Error(message) }
  const local = state.session.role === 'local-church-clerk'
  const district = state.session.role === 'district-clerk'
  const sameChurch = row => requireValue(local && row.churchId === state.session.churchId, 'This record is outside the selected local congregation.')
  const id = () => action.id || crypto.randomUUID()
  const stamp = action.at || new Date().toISOString()
  const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date
  const validCount = count => count !== '' && Number.isInteger(Number(count)) && Number(count) >= 0
  if (action.type === 'clerk.baptism') {
    const value = action.value; sameChurch(value)
    requireValue(state.members.some(member => member.id === value.memberId && member.churchId === value.churchId), 'Choose a member in the selected congregation.')
    requireValue(validDate(value.date), 'Enter a valid baptism date.')
    requireValue(!state.baptisms.some(row => row.memberId === value.memberId), 'This sample member already has a baptism record.')
    next.baptisms.push({ id: id(), churchId: value.churchId, memberId: value.memberId, date: value.date, notes: value.notes || '' })
  } else if (action.type === 'clerk.attendance') {
    const value = action.value; sameChurch(value)
    requireValue(validDate(value.date) && ['Sabbath School', 'Divine Service', 'Midweek'].includes(value.service), 'Choose a valid service and date.')
    requireValue(['adults', 'children', 'visitors'].every(key => validCount(value[key])), 'Use non-negative whole numbers for attendance.')
    requireValue(!state.attendance.some(row => row.churchId === value.churchId && row.date === value.date && row.service === value.service), 'That service already has a sample attendance entry for this date.')
    next.attendance.push({ ...value, id: id(), adults: Number(value.adults), children: Number(value.children), visitors: Number(value.visitors) })
  } else if (action.type === 'clerk.report.save') {
    const value = action.value; sameChurch(value)
    requireValue(clerkQuarters.some(quarter => quarter.id === value.quarter), 'Choose a sample reporting quarter.')
    const existing = state.clerkReports.find(row => row.id === value.id)
    if (value.id) { requireValue(existing, 'This report no longer exists.'); sameChurch(existing); requireValue(existing.quarter === value.quarter, 'Keep the original reporting quarter.'); requireValue(['Draft', 'Correction requested'].includes(existing.status), 'Only drafts and reports needing corrections can be edited.') }
    requireValue(!state.clerkReports.some(row => row.id !== value.id && row.churchId === value.churchId && row.quarter === value.quarter), 'This congregation already has a report for that quarter.')
    requireValue(Object.keys(figureLabels).every(key => validCount(value.figures?.[key])), 'Complete all figures using non-negative whole numbers.')
    const figures = Object.fromEntries(Object.keys(figureLabels).map(key => [key, Number(value.figures[key])]))
    requireValue(figures.activeMembers + figures.inactiveMembers === figures.registeredMembers, 'Active and inactive members must add up to registered members.')
    requireValue(figures.attendanceSessions !== 0 || figures.attendanceTotal === 0, 'Attendance must be zero when there are no recorded services.')
    if (action.submit) { requireValue(value.narrative.trim(), 'Add a quarterly summary before submitting.'); if (existing?.status === 'Correction requested') requireValue(value.responseNote?.trim(), 'Explain the correction before resubmitting.') }
    const status = action.submit ? (existing?.submissionCount ? 'Resubmitted' : 'Submitted') : existing?.status || 'Draft'
    const row = { id: existing?.id || id(), churchId: value.churchId, quarter: value.quarter, figures, narrative: value.narrative, responseNote: value.responseNote || '', correctionNote: existing?.correctionNote || '', status, submissionCount: (existing?.submissionCount || 0) + (action.submit ? 1 : 0), history: [...(existing?.history || []), { action: action.submit ? status === 'Resubmitted' ? 'Quarterly report resubmitted' : 'Quarterly report submitted' : 'Draft saved', actor: 'Sample Local Church Clerk', at: stamp, note: value.responseNote || '', ...(action.submit ? { figures: { ...figures } } : {}) }] }
    row.submittedSnapshot = action.submit ? { figures: { ...figures }, narrative: row.narrative, responseNote: row.responseNote } : existing?.submittedSnapshot || null
    if (existing) next.clerkReports = next.clerkReports.map(report => report.id === row.id ? row : report)
    else next.clerkReports.push(row)
  } else if (action.type === 'clerk.report.review') {
    requireValue(district, 'Switch Demo role to District Clerk to review quarterly reports.')
    const row = next.clerkReports.find(report => report.id === action.reportId)
    requireValue(row && ['Submitted', 'Resubmitted'].includes(row.status), 'Only submitted or resubmitted quarterly reports can be reviewed.')
    requireValue(['correction', 'received'].includes(action.outcome), 'Choose a valid report action.')
    row.submittedSnapshot ||= { figures: { ...row.figures }, narrative: row.narrative, responseNote: row.responseNote }
    if (action.outcome === 'correction') requireValue(action.note?.trim(), 'Write the correction needed by the local clerk.')
    row.status = action.outcome === 'correction' ? 'Correction requested' : 'Received'
    if (action.outcome === 'correction') { row.correctionNote = action.note.trim(); row.responseNote = '' }
    row.history.push({ action: row.status === 'Received' ? 'Report received' : 'Correction requested', actor: 'Sample District Clerk', at: stamp, note: action.note?.trim() || '' })
  } else throw new Error('Unknown clerk demo action.')
  return next
}
