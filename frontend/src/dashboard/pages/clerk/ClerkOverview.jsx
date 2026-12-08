import { Link } from 'react-router-dom'
import { DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import { demoButton, demoSecondary } from '../../demo/demoUiUtils'
import { useDemo } from '../../demo/demoStore'
import { churchName } from '../../demo/demoData'
import { averageAttendance, congregationFigures, quarterForPeriod, quarterLabel } from '../../demo/clerkModel'

export function LocalClerkOverview() {
  const state = useDemo()
  const quarter = quarterForPeriod(state.session.periodId)
  const figures = congregationFigures(state, state.session.churchId, quarter)
  const report = state.clerkReports.find(row => row.churchId === state.session.churchId && row.quarter === quarter)
  return <DemoPage title="Local Church Clerk overview" description={`${churchName(state.session.churchId, state)} · ${quarterLabel(quarter)}. Only this congregation’s fictional records appear in the local clerk screens.`} actions={<Link className={demoButton} to={`/cdsdac/clerk-reports/${report?.id || 'new'}`}>{report ? 'Open current quarterly report' : 'Prepare quarterly report'}</Link>}>
    <DemoStats items={[["Registered at quarter end", figures.registeredMembers], ['Baptisms this quarter', figures.baptisms], ['Recorded services', figures.attendanceSessions], ['Average service attendance', averageAttendance(figures)]]} />
    <div className="grid gap-5 lg:grid-cols-2"><section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">Clerk workspace</h2><div className="flex flex-wrap gap-3">{[['Members', 'members'], ['Baptisms', 'baptisms'], ['Membership Transfers', 'transfers'], ['Attendance', 'attendance'], ['Clerk Reports', 'clerk-reports']].map(([label, path]) => <Link key={path} to={`/cdsdac/${path}`} className={demoSecondary}>{label}</Link>)}</div><p className="text-xs leading-relaxed text-slate-500">Transfer statuses are sample record labels, not an approval process. Baptism and transfer records do not automatically change the member register.</p></section><section className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50 p-6"><h2 className="text-lg font-bold text-indigo-900">Quarterly report progress</h2>{report ? <><DemoStatus value={report.status} />{report.status === 'Correction requested' && <p className="whitespace-pre-line text-sm text-amber-900"><strong>District note:</strong> {report.correctionNote}</p>}<p className="text-sm leading-relaxed text-indigo-900">Open the report to edit a draft, read a correction note or inspect the shared submission history.</p></> : <p className="text-sm text-indigo-900">No quarterly report has been prepared yet.</p>}<p className="text-xs text-indigo-800">Demo scenario: submit locally → preview District Clerk → request a correction → return locally → revise and resubmit. The same saved report follows both role views.</p></section></div>
  </DemoPage>
}
export function DistrictClerkOverview() {
  const state = useDemo()
  const quarter = quarterForPeriod(state.session.periodId)
  const reports = state.clerkReports.filter(report => report.quarter === quarter)
  const rows = state.congregations.map(church => ({ church, figures: congregationFigures(state, church.id, quarter), report: reports.find(report => report.churchId === church.id) }))
  return <DemoPage title="District Clerk overview" description={`${quarterLabel(quarter)} · congregation-level membership, baptism and reporting totals. No personal membership records are displayed.`} actions={<Link to="/cdsdac/clerk-inbox" className={demoButton}>Open Report Inbox</Link>}>
    <DemoStats items={[["Registered members", rows.reduce((sum, row) => sum + row.figures.registeredMembers, 0)], ['Baptisms recorded', rows.reduce((sum, row) => sum + row.figures.baptisms, 0)], ['Reports awaiting review', reports.filter(report => ['Submitted', 'Resubmitted'].includes(report.status)).length], ['Reports needing correction', reports.filter(report => report.status === 'Correction requested').length]]} />
    <div className="flex flex-wrap gap-3"><Link to="/cdsdac/membership-statistics" className={demoSecondary}>Membership Statistics</Link><Link to="/cdsdac/district-reports" className={demoSecondary}>Compiled District Reports</Link><Link to="/cdsdac/transfer-tracker" className={demoSecondary}>Read-only Transfer Tracker</Link></div>
    <DemoTable headings={['Congregation', 'Registered members', 'Baptisms', 'Quarterly report']}>{rows.map(({ church, figures, report }) => <tr key={church.id}><td className="px-5 py-4 font-semibold">{church.name}</td><td className="px-5 py-4">{figures.registeredMembers}</td><td className="px-5 py-4">{figures.baptisms}</td><td className="px-5 py-4">{report ? <DemoStatus value={report.status} /> : 'Not submitted'}</td></tr>)}</DemoTable>
    <p className="rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-sm leading-relaxed text-indigo-900">Shared scenario: a local clerk’s submitted quarterly report appears in the inbox. Request a correction with a note; the local clerk can then revise and resubmit. Received reports alone contribute saved figures to the compiled preview.</p>
  </DemoPage>
}
