import { ActionButton } from '../components/ActionControls'
import { useState } from 'react'
import { PastorComparison,PastorExport } from '../components/PastorReportTools'
import './Pastor.css'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useDemo } from '../demo/demoStore'
import { churchName, departmentName } from '../demo/demoData'
import { averageAttendance } from '../demo/clerkModel'
import { pastorActivity, pastorProgrammes, pastorSummary } from '../demo/pastorModel'
import { DemoDialog, DemoEmpty, DemoField, DemoPage, DemoStats, DemoStatus, DemoTable } from '../components/DemoUi'
import ReportHistory from '../components/ReportHistory'
import { ReportDetail } from './Reports'
import { demoControl, demoSecondary, money } from '../demo/demoUiUtils'

function Status({ report }) { return report ? <DemoStatus value={report.status} /> : <span>Not submitted</span> }
function ProgrammeList({ rows }) {
  const state = useDemo()
  const [viewing, setViewing] = useState(null)
  return <>{rows.length ? <DemoTable headings={['Date', 'Programme', 'Congregation', 'Department', 'Status', 'Details']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4">{row.date}</td><td className="px-5 py-4 font-semibold">{row.title}</td><td className="px-5 py-4">{churchName(row.churchId, state)}</td><td className="px-5 py-4">{departmentName(row.departmentId, state)}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4"><ActionButton className="font-semibold text-indigo-600" onClick={() => setViewing(row)}>View programme</ActionButton></td></tr>)}</DemoTable> : <DemoEmpty text="No programmes in this period and congregation selection." />}{viewing && <DemoDialog title={viewing.title} onClose={() => setViewing(null)}><div className="space-y-4"><DemoStatus value={viewing.status} /><p>{viewing.date} · {churchName(viewing.churchId, state)} · {departmentName(viewing.departmentId, state)}</p><p>{viewing.description}</p><p>Expected attendance: {viewing.expectedAttendance}</p></div></DemoDialog>}</>
}
function ReportingStatus({ rows }) {
  const state = useDemo()
  return <DemoTable headings={['Congregation', 'Clerk (quarter)', 'Treasury (month)', 'Department reports (month)', 'Summary']}>{rows.map(({ church, summary }) => <tr key={church.id}><td className="px-5 py-4 font-semibold">{church.name}</td><td className="px-5 py-4"><Status report={summary.clerk} /></td><td className="px-5 py-4"><Status report={summary.treasury} /></td><td className="px-5 py-4">{summary.reports.length ? summary.reports.map(report => <p key={report.id} className="my-1">{departmentName(report.departmentId, state)}: <DemoStatus value={report.status} /></p>) : 'Not submitted'}</td><td className="px-5 py-4"><Link className="font-semibold text-indigo-600" to={`/cdsdac/churches/${church.id}`}>View summary</Link></td></tr>)}</DemoTable>
}
export function PastorOverview() {
  const state = useDemo()
  const rows = state.congregations.map(church => ({ church, summary: pastorSummary(state, church.id) }))
  const today = new Date().toISOString().slice(0, 10)
  const upcoming = pastorProgrammes(state).filter(row => row.status === 'Planned' && row.date >= today)
  const activity = pastorActivity(state).slice(0, 8)
  return <DemoPage title="District Pastor overview">
    <DemoStats items={[["Congregations", rows.length], ['Clerk reports received', rows.filter(row => row.summary.clerk?.status === 'Received').length], ['Treasury reports received', rows.filter(row => row.summary.treasury?.status === 'Received').length], ['Upcoming programmes', upcoming.length]]} />
    <section className="space-y-4"><h2 className="text-xl font-bold">Reporting status</h2><ReportingStatus rows={rows} /></section>
    <section className="space-y-4"><h2 className="text-xl font-bold">Upcoming programmes</h2><ProgrammeList rows={upcoming.slice(0, 5)} /><Link className={demoSecondary} to="/cdsdac/district-calendar">Open District Calendar</Link></section>
    <section className="space-y-4"><h2 className="text-xl font-bold">Recent district activity</h2>{activity.length ? <ol className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">{activity.map(entry => <li key={entry.id} className="border-b border-slate-100 pb-3 text-sm"><p className="font-semibold">{entry.category} · {entry.action}</p><p>{churchName(entry.churchId, state)} · {entry.actor} · {new Date(entry.at).toLocaleString('en-GB', { timeZone: 'UTC' })}</p></li>)}</ol> : <DemoEmpty text="No shared report activity recorded in this month." />}</section>
  </DemoPage>
}
export function PastorCongregations() {
  const state = useDemo()
  return <DemoPage title="Congregations" description={`Congregation summaries for ${state.session.periodId}.`}><ReportingStatus rows={state.congregations.map(church => ({ church, summary: pastorSummary(state, church.id) }))} /></DemoPage>
}
function Summary({ church }) {
  const state = useDemo()
  const summary = pastorSummary(state, church.id)
  return <section aria-label={`${church.name} report summary`} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-xl font-bold">{church.name}</h2><p className="text-sm text-slate-500">{church.location} · {summary.clerk && summary.clerk.status !== 'Draft' ? 'Submitted clerk figures' : 'No submitted quarterly report'}</p>
    <DemoStats items={[["Registered members (quarter)", summary.figures?.registeredMembers ?? 'Not reported'], ['Baptisms (quarter)', summary.figures?.baptisms ?? 'Not reported'], ['Average service attendance (quarter)', summary.figures ? averageAttendance(summary.figures) : 'Not reported'], ['Programmes (month)', summary.programmes.length]]} />
    <p className="text-sm">Service attendance (quarter): {summary.figures ? `${summary.figures.attendanceTotal ?? 0} visits across ${summary.figures.attendanceSessions ?? 0} services` : 'Not reported'}. Department programme attendance (month): {summary.reports.length ? `${summary.reports.reduce((sum,row)=>sum+Number(row.attendance || 0),0)} visits from ${summary.reports.length} submitted reports` : 'Not reported'}.</p>
    <div className="grid gap-5 md:grid-cols-2"><section className="space-y-3"><h3 className="font-bold">Clerk report · {summary.quarter}</h3><Status report={summary.clerk} />{summary.clerk && summary.clerk.status !== 'Draft' && <p className="text-sm">{summary.clerk?.narrative || 'No quarterly report available.'}</p>}</section><section className="space-y-3"><h3 className="font-bold">Treasury summary · {state.session.periodId}</h3><Status report={summary.treasury} />{summary.treasuryFigures ? <><p className="text-sm">Receipts: {money(summary.treasuryFigures.receipts)} · Expenses: {money(summary.treasuryFigures.expenses)} · Balance: {money(summary.treasuryFigures.balance)}</p><p className="text-sm">{summary.treasury.summary}</p></> : <p className="text-sm text-slate-500">No submitted treasury totals for this period.</p>}</section></div>
  </section>
}
export function PastorCongregationDetail() {
  const { id } = useParams()
  const state = useDemo()
  const church = state.congregations.find(row => row.id === id)
  if (!church) return <DemoEmpty text="Congregation not found." />
  return <DemoPage title="Congregation summary" description={`${church.name} · ${state.session.periodId}`}><Link className={demoSecondary} to="/cdsdac/churches">All congregations</Link><Summary church={church} /><Link className={demoSecondary} to={`/cdsdac/reports?church=${id}`}>View congregation reports</Link><ProgrammeList rows={pastorProgrammes(state).filter(row => row.churchId === id)} /></DemoPage>
}
export function PastorCalendar() {
  const state = useDemo()
  const [church, setChurch] = useState('')
  const [day, setDay] = useState('')
  const period = state.session.periodId
  const rows = pastorProgrammes(state).filter(row => !church || row.churchId === church)
  const [year, month] = period.split('-').map(Number)
  const offset = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return <DemoPage title="District Calendar" description={`Calendar for ${period}, populated from shared local and district programmes. Select a day to filter the agenda below.`}>
    <DemoField label="Calendar congregation"><select className={`${demoControl} max-w-sm`} value={church} onChange={event => { setChurch(event.target.value); setDay('') }}><option value="">All congregations and district-wide</option><option value="district">District-wide</option>{state.congregations.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></DemoField>
    <section aria-label={`Programme calendar ${period}`} className="rounded-xl border border-slate-200 bg-white"><div className="min-w-0"><div className="grid grid-cols-7 bg-slate-50">{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(label => <div key={label} className="min-w-0 p-1.5 text-center text-[10px] font-semibold sm:p-3 sm:text-xs"><span className="sm:hidden">{label.slice(0,1)}</span><span className="hidden sm:inline">{label}</span></div>)}</div><div className="grid grid-cols-7">{Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, index) => { const number = index - offset + 1; const date = `${period}-${String(number).padStart(2, '0')}`; const events = rows.filter(row => row.date === date); return number < 1 || number > days ? <div key={index} className="min-h-16 border-t border-r border-slate-100 bg-slate-50 sm:min-h-28" /> : <ActionButton key={index} aria-label={`Show programmes on ${date}: ${events.length}`} aria-pressed={day === date} className={`min-h-16 min-w-0 border-t border-r border-slate-100 p-1 sm:min-h-28 sm:p-2 text-left align-top hover:bg-indigo-50 ${day === date ? 'bg-indigo-50 ring-2 ring-inset ring-indigo-500' : ''}`} onClick={() => setDay(day === date ? '' : date)}><span className="text-sm font-semibold">{number}</span>{events.map(row => <span key={row.id} className="mt-1 block truncate rounded bg-indigo-100 p-1 text-[9px] text-indigo-900 sm:text-xs" title={row.title}><span className="sm:hidden">•</span><span className="hidden sm:inline">{row.title}</span></span>)}</ActionButton> })}</div></div></section>
    <section className="space-y-4"><div className="flex items-center gap-4"><h2 className="text-xl font-bold">Programme agenda {day || period}</h2>{day && <ActionButton className={demoSecondary} onClick={() => setDay('')}>Show entire month</ActionButton>}</div><ProgrammeList rows={rows.filter(row => !day || row.date === day)} /></section>
  </DemoPage>
}
export function PastorReports() {
  const state = useDemo()
  const [params, setParams] = useSearchParams()
  const churchId = params.get('church') || ''
  const [viewing, setViewing] = useState(null)
  const [department,setDepartment]=useState(''),[status,setStatus]=useState(''),[search,setSearch]=useState('')
  const selected = state.congregations.filter(row => !churchId || row.id === churchId)
  const reports = state.reports.filter(row => row.month === state.session.periodId && row.status !== 'Draft' && (!churchId || row.churchId === churchId) && (!department || row.departmentId===department) && (!status || row.status===status) && `${state.programmes.find(item=>item.id===row.programmeId)?.title || ''} ${row.summary || ''}`.toLowerCase().includes(search.trim().toLowerCase()))
  const report = reports.find(row => row.id === params.get('report'))
  const close = () => { const next = new URLSearchParams(params); next.delete('report'); setParams(next); setViewing(null) }
  return <DemoPage title="Pastor reports" description="Membership, attendance, department activity and treasury summaries from submitted reports."><PastorExport churchIds={selected.map(church=>church.id)} reports={reports}/><PastorComparison churchIds={selected.map(church=>church.id)}/><DemoField label="Report congregation"><select className={`${demoControl} max-w-sm`} value={churchId} onChange={event => { const next = new URLSearchParams(params); next.delete('report'); if (event.target.value) next.set('church', event.target.value); else next.delete('church'); setParams(next) }}><option value="">All congregations</option>{state.congregations.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></DemoField>
    {selected.length ? selected.map(church => <div key={church.id} className="space-y-3"><Summary church={church} /><div className="flex flex-wrap gap-3">{['clerk', 'treasury'].map(kind => { const summary = pastorSummary(state, church.id); const value = summary[kind]; return value && value.status !== 'Draft' && <ActionButton key={kind} className={demoSecondary} onClick={() => setViewing({ ...value, kind })}>View {church.name} {kind} report history</ActionButton> })}</div></div>) : <DemoEmpty text="No congregation matches this selection." />}
    <section className="space-y-4"><div className="pastor-print-hide grid gap-3 sm:grid-cols-3"><label className="space-y-2 text-sm"><span>Search department reports</span><input aria-label="Search department reports" className={demoControl} value={search} onChange={event=>setSearch(event.target.value)} /></label><label className="space-y-2 text-sm"><span>Department</span><select aria-label="Report department" className={demoControl} value={department} onChange={event=>setDepartment(event.target.value)}><option value="">All departments</option>{state.departments.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label><label className="space-y-2 text-sm"><span>Report status</span><select aria-label="Report status" className={demoControl} value={status} onChange={event=>setStatus(event.target.value)}><option value="">All submitted reports</option>{['Submitted','Returned','Approved'].map(value=><option key={value}>{value}</option>)}</select></label></div><h2 className="text-xl font-bold">Department activity · {state.session.periodId}</h2>{reports.length ? <DemoTable headings={['Congregation', 'Department / programme', 'Attendance visits', 'Status', 'Details']}>{reports.map(row => <tr key={row.id}><td className="px-5 py-4">{churchName(row.churchId, state)}</td><td className="px-5 py-4">{departmentName(row.departmentId, state)}<p>{state.programmes.find(programme => programme.id === row.programmeId)?.title}</p></td><td className="px-5 py-4">{row.attendance}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4"><ActionButton className="font-semibold text-indigo-600" onClick={() => { const next = new URLSearchParams(params); next.set('report', row.id); setParams(next) }}>Open report</ActionButton></td></tr>)}</DemoTable> : <DemoEmpty text="No shared department reports in this congregation and period." />}</section>
    {report && <ReportDetail report={report} onClose={close} />}
    {viewing && <DemoDialog title={`${churchName(viewing.churchId, state)} ${viewing.kind} report`} onClose={close}><div className="space-y-4"><DemoStatus value={viewing.status} /><p>{viewing.narrative || viewing.summary}</p>{viewing.correctionNote && <p>Correction requested: {viewing.correctionNote}</p>}<ReportHistory report={viewing} /></div></DemoDialog>}
  </DemoPage>
}
