import { congregationFigures, districtReportView, quarterForPeriod } from './clerkModel'
import { treasuryReportView } from './treasuryModel'

export function pastorSummary(state, churchId, periodId = state.session.periodId) {
  const quarter = quarterForPeriod(periodId)
  const clerk = districtReportView(state.clerkReports.find(row => row.churchId === churchId && row.quarter === quarter))
  const treasury = treasuryReportView(state.treasuryReports.find(row => row.churchId === churchId && row.periodId === periodId))
  const programmes = state.programmes.filter(row => row.churchId === churchId && row.date.startsWith(periodId))
  const reports = state.reports.filter(row => row.churchId === churchId && row.month === periodId && row.status !== 'Draft')
  const attendance = state.attendance.filter(row => row.churchId === churchId && row.date.startsWith(periodId))
  return { quarter, clerk, treasury, programmes, reports, attendance,
    figures: clerk && clerk.status !== 'Draft' ? clerk.figures : congregationFigures(state, churchId, quarter),
    treasuryFigures: treasury && treasury.status !== 'Draft' ? treasury.figures : null,
  }
}
export function pastorProgrammes(state, periodId = state.session.periodId) {
  return state.programmes.filter(row => row.date.startsWith(periodId)).slice().sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
}
export function pastorActivity(state, periodId = state.session.periodId) {
  const quarter = quarterForPeriod(periodId)
  const sources = [
    ...state.clerkReports.filter(row => row.quarter === quarter && row.status !== 'Draft').map(row => ({ ...districtReportView(row), category: 'Clerk' })),
    ...state.treasuryReports.filter(row => row.periodId === periodId && row.status !== 'Draft').map(row => ({ ...row, category: 'Treasury' })),
    ...state.reports.filter(row => row.month === periodId && row.status !== 'Draft').map(row => ({ ...row, category: 'Department' })),
  ]
  return sources.flatMap(row => row.history.filter(entry => entry.at.startsWith(periodId) && !entry.action.toLowerCase().includes('draft')).map((entry, index) => ({ ...entry, id: `${row.category}:${row.id}:${index}`, churchId: row.churchId, category: row.category }))).sort((a, b) => b.at.localeCompare(a.at))
}
