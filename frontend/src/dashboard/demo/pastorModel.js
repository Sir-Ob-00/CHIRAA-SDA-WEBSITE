import { districtReportView, quarterForPeriod } from './clerkModel'
import { treasuryReportView } from './treasuryModel'

export function pastorSummary(state, churchId, periodId = state.session.periodId) {
  const quarter = quarterForPeriod(periodId)
  const clerk = districtReportView(state.clerkReports.find(row => row.churchId === churchId && row.quarter === quarter))
  const treasury = treasuryReportView(state.treasuryReports.find(row => row.churchId === churchId && row.periodId === periodId))
  const programmes = state.programmes.filter(row => row.churchId === churchId && row.date.startsWith(periodId))
  const reports = state.reports.filter(row => row.churchId === churchId && row.month === periodId && row.status !== 'Draft')
  const attendance = state.attendance.filter(row => row.churchId === churchId && row.date.startsWith(periodId))
  return { quarter, clerk, treasury, programmes, reports, attendance,
    figures: clerk && clerk.status !== 'Draft' ? clerk.submittedSnapshot?.figures || null : null,
    treasuryFigures: treasury && treasury.status !== 'Draft' ? treasury.submittedSnapshot?.figures || null : null,
  }
}
export function pastorProgrammes(state, periodId = state.session.periodId) {
  return state.programmes.filter(row => row.date.startsWith(periodId)).slice().sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
}
export function pastorActivity(state, periodId = state.session.periodId) {
  return (Array.isArray(state.activity)?state.activity:[]).map(entry=>({...entry,at:entry.createdAt || entry.at,actor:entry.actorName || entry.actor || 'Church officer',category:({clerk:'Clerk',treasury:'Treasury',programme:'Department'})[entry.category] || entry.category})).filter(entry=>entry.at?.startsWith(periodId)).sort((a,b)=>b.at.localeCompare(a.at))
}
export function pastorTotals(state,churchIds,periodId=state.session.periodId) {
  const rows=churchIds.map(id=>pastorSummary(state,id,periodId))
  const clerk=rows.filter(row=>row.figures),treasury=rows.filter(row=>row.treasuryFigures)
  return {clerkChurchIds:churchIds.filter((id,index)=>rows[index].figures).sort().join('|'),treasuryChurchIds:churchIds.filter((id,index)=>rows[index].treasuryFigures).sort().join('|'),members:clerk.length?clerk.reduce((sum,row)=>sum+Number(row.figures.registeredMembers || 0),0):null,baptisms:clerk.length?clerk.reduce((sum,row)=>sum+Number(row.figures.baptisms || 0),0):null,receipts:treasury.length?treasury.reduce((sum,row)=>sum+Number(row.treasuryFigures.receipts || 0),0):null,balance:treasury.length?treasury.reduce((sum,row)=>sum+Number(row.treasuryFigures.balance || 0),0):null,clerkCoverage:`${clerk.length}/${rows.length}`,treasuryCoverage:`${treasury.length}/${rows.length}`}
}
