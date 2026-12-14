import { ActionButton, ActionForm } from '../../components/ActionControls'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DemoEmpty, DemoField, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { churchName } from '../../demo/demoData'
import { averageAttendance, districtReportView, figureLabels, quarterForPeriod, quarterLabel } from '../../demo/clerkModel'
import ReportHistory from '../../components/ReportHistory'

export function ReportFigures({ figures }) {
  return <dl className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">{Object.entries(figureLabels).map(([key, label]) => <div key={key}><dt className="text-slate-500">{label}</dt><dd className="mt-1 text-xl font-semibold">{figures[key]}</dd></div>)}<div><dt className="text-slate-500">Average per recorded service</dt><dd className="mt-1 text-xl font-semibold">{averageAttendance(figures)}</dd></div></dl>
}
function ScenarioGuide({ report }) {
  const state = useDemo()
  return <aside className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-sm text-indigo-900"><h2 className="font-bold">Shared report workflow</h2><p>The local clerk submits the report. A District Clerk can review it, request a correction, and add a note. The local clerk can then revise and resubmit it.</p><p className="text-xs">Current status: <strong>{report.status}</strong> · {churchName(report.churchId, state)} · {quarterLabel(report.quarter)}. Updates are stored in the backend and are visible to accounts with the relevant assignment.</p></aside>
}
function LocalReportEditor({ report, quarter }) {
  const state = useDemo()
  const navigate = useNavigate()
  const [value, setValue] = useState(() => report || { churchId: state.session.churchId, quarter, figures: state.clerkFigures, narrative: '', responseNote: '' })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  return <ActionForm className="space-y-6" onSubmit={async event => {
    event.preventDefault()
    const submit = event.nativeEvent.submitter?.value === 'submit'
    const saved = await dispatchDemo({ type: 'clerk.report.save', value: { ...value, id: report?.id }, submit, id: report?.id })
    if (!saved) { setError('Unable to save the report. Check the message above and try again.'); return }
    setError('')
    setMessage(submit ? 'Quarterly report submitted.' : 'Draft saved.')
    if (!report) navigate(`/cdsdac/clerk-reports/${saved.id}`, { replace: true })
  }}><DemoNotice error message={error} /><DemoNotice message={message} />
    {report?.correctionNote && <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><h2 className="font-bold">District correction note</h2><p className="whitespace-pre-line">{report.correctionNote}</p></div>}
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">Quarterly congregation figures</h2><p className="mt-2 text-xs leading-relaxed text-slate-500">These are editable report snapshots, separate from the live register. Registered membership is a register count, not an automatic baptism/transfer roll-forward. Transfer figures count non-withdrawn records.</p></div><ActionButton type="button" className={demoSecondary} onClick={() => setValue({ ...value, figures: state.clerkFigures })}>Refresh figures from records</ActionButton></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(figureLabels).map(([key, label]) => <DemoField key={key} label={label}><input required type="number" min="0" step="1" className={demoControl} value={value.figures[key]} onChange={event => setValue({ ...value, figures: { ...value.figures, [key]: event.target.value } })} /></DemoField>)}</div>
      <DemoField label="Quarterly summary"><textarea required rows={4} className={demoControl} value={value.narrative} onChange={event => setValue({ ...value, narrative: event.target.value })} /></DemoField>
      {report?.status === 'Correction requested' && <DemoField label="Response to the correction note"><textarea required rows={3} className={demoControl} value={value.responseNote} onChange={event => setValue({ ...value, responseNote: event.target.value })} /></DemoField>}
      <p className="text-xs text-slate-500">Save draft before switching roles or leaving this page. Only submitting makes the report available in the district inbox.</p>
      <div className="flex flex-wrap justify-end gap-3"><ActionButton value="draft" formNoValidate className={demoSecondary}>Save quarterly draft</ActionButton><ActionButton value="submit" className={demoButton}>{report?.status === 'Correction requested' ? 'Resubmit quarterly report' : 'Submit quarterly report'}</ActionButton></div>
    </section>
  </ActionForm>
}
export function LocalClerkReports() {
  const state = useDemo()
  const quarter = quarterForPeriod(state.session.periodId)
  const [status, setStatus] = useState('')
  const reports = state.clerkReports.filter(report => report.churchId === state.session.churchId)
  const current = reports.find(report => report.quarter === quarter)
  const rows = reports.filter(report => !status || report.status === status)
  return <DemoPage title="Clerk Reports" description={`Quarterly report status and history for ${churchName(state.session.churchId, state)}. Active quarter: ${quarterLabel(quarter)}.`} actions={<Link className={demoButton} to={`/cdsdac/clerk-reports/${current?.id || 'new'}`}>{current ? 'Open current quarterly report' : 'Prepare quarterly report'}</Link>}>
    <DemoStats items={[["Reports saved", reports.length], ['Awaiting district review', reports.filter(report => ['Submitted', 'Resubmitted'].includes(report.status)).length], ['Corrections requested', reports.filter(report => report.status === 'Correction requested').length], ['Received', reports.filter(report => report.status === 'Received').length]]} />
    <select aria-label="Filter clerk report status" className={`${demoControl} max-w-56`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All report statuses</option>{['Draft', 'Submitted', 'Correction requested', 'Resubmitted', 'Received'].map(label => <option key={label}>{label}</option>)}</select>
    {rows.length ? <DemoTable headings={['Quarter', 'Status', 'Submissions', 'Action']}>{rows.map(report => <tr key={report.id}><td className="px-5 py-4 font-semibold">{quarterLabel(report.quarter)}</td><td className="px-5 py-4"><DemoStatus value={report.status} /></td><td className="px-5 py-4">{report.submissionCount}</td><td className="px-5 py-4"><Link to={`/cdsdac/clerk-reports/${report.id}`} className="font-semibold text-indigo-600">Open quarterly report</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No saved quarterly reports match this status." />}
  </DemoPage>
}
export function LocalReportDetail() {
  const { id } = useParams()
  const state = useDemo()
  const quarter = quarterForPeriod(state.session.periodId)
  const existing = state.clerkReports.find(report => report.churchId === state.session.churchId && (id === 'new' ? report.quarter === quarter : report.id === id))
  if (id === 'new' && existing) return <DemoPage title="Quarterly report already exists" description="Edit the saved report rather than creating a duplicate."><Link to={`/cdsdac/clerk-reports/${existing.id}`} className={demoButton}>Open existing quarterly report</Link></DemoPage>
  if (id !== 'new' && !existing) return <DemoPage title="Report not found" description="This report is unavailable in the selected congregation."><Link to="/cdsdac/clerk-reports" className={demoSecondary}>Back to clerk reports</Link></DemoPage>
  const editable = !existing || ['Draft', 'Correction requested'].includes(existing.status)
  return <DemoPage title="Quarterly clerk report" description={`${churchName(state.session.churchId, state)} · ${quarterLabel(existing?.quarter || quarter)} · submitted figures are shared with the District Clerk.`}>
    <Link to="/cdsdac/clerk-reports" className="text-sm font-semibold text-indigo-600">← Clerk Reports</Link>
    {existing && <><DemoStatus value={existing.status} /><ScenarioGuide report={existing} /></>}
    {editable ? <LocalReportEditor key={existing?.id || quarter} report={existing} quarter={quarter} /> : <><ReportFigures figures={existing.figures} /><section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Submitted summary</h2><p className="whitespace-pre-line text-sm text-slate-600">{existing.narrative}</p>{existing.correctionNote && <p className="whitespace-pre-line text-sm text-amber-800">Latest district note: {existing.correctionNote}</p>}{existing.responseNote && <p className="whitespace-pre-line text-sm text-indigo-700">Local clerk response: {existing.responseNote}</p>}<p className="text-xs text-slate-500">Submitted, resubmitted and received reports are read-only locally unless the district clerk requests a correction.</p></section></>}
    {existing && <ReportHistory report={existing} renderEntry={entry => entry.figures && <details className="mt-2"><summary className="cursor-pointer text-xs font-semibold text-indigo-600">Figures saved with this submission</summary><div className="mt-3"><ReportFigures figures={entry.figures} /></div></details>} />}
  </DemoPage>
}

export function ReportInbox() {
  const state = useDemo()
  const quarter = quarterForPeriod(state.session.periodId)
  const [church, setChurch] = useState('')
  const [status, setStatus] = useState('')
  const reports = state.clerkReports.filter(report => report.quarter === quarter && report.status !== 'Draft').map(districtReportView)
  const rows = reports.filter(report => (!church || report.churchId === church) && (!status || report.status === status))
  return <DemoPage title="Report Inbox" description={`Submitted congregation-level clerk reports for ${quarterLabel(quarter)}. No individual membership records are shown.`}>
    <DemoStats items={[["Submitted / resubmitted", reports.filter(report => ['Submitted', 'Resubmitted'].includes(report.status)).length], ['Corrections requested', reports.filter(report => report.status === 'Correction requested').length], ['Received for compilation', reports.filter(report => report.status === 'Received').length]]} />
    <div className="flex flex-wrap gap-3"><select aria-label="Filter inbox congregation" className={`${demoControl} max-w-56`} value={church} onChange={event => setChurch(event.target.value)}><option value="">All congregations</option>{state.congregations.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select><select aria-label="Filter inbox status" className={`${demoControl} max-w-56`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All inbox statuses</option>{['Submitted', 'Correction requested', 'Resubmitted', 'Received'].map(label => <option key={label}>{label}</option>)}</select></div>
    {rows.length ? <DemoTable headings={['Congregation', 'Quarter', 'Registered members', 'Baptisms', 'Status', 'Action']}>{rows.map(report => <tr key={report.id}><td className="px-5 py-4 font-semibold">{churchName(report.churchId, state)}</td><td className="px-5 py-4">{quarterLabel(report.quarter)}</td><td className="px-5 py-4">{report.figures.registeredMembers}</td><td className="px-5 py-4">{report.figures.baptisms}</td><td className="px-5 py-4"><DemoStatus value={report.status} /></td><td className="px-5 py-4"><Link to={`/cdsdac/clerk-inbox/${report.id}`} className="font-semibold text-indigo-600">View quarterly report</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No submitted quarterly reports match these filters. Local drafts appear here only after submission." />}
  </DemoPage>
}
export function DistrictReportDetail() {
  const { id } = useParams()
  const state = useDemo()
  const report = state.clerkReports.find(row => row.id === id && row.status !== 'Draft')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  if (!report) return <DemoPage title="Report unavailable" description="This quarterly report has not been submitted or does not exist."><Link to="/cdsdac/clerk-inbox" className={demoSecondary}>Return to inbox</Link></DemoPage>
  const shown = districtReportView(report)
  const review = async outcome => {
    const saved = await dispatchDemo({ type: 'clerk.report.review', reportId: report.id, outcome, note })
    if (!saved) { setError('Unable to review this report. Check your access and try again.'); return }
    setError('')
    setMessage(outcome === 'correction' ? 'Correction requested. The local clerk can now see this note and revise the report.' : 'Report marked received for the compiled report.')
  }
  return <DemoPage title="Quarterly report review" description={`${churchName(report.churchId, state)} · ${quarterLabel(report.quarter)}. Figures and summary show the last submitted snapshot; local draft corrections stay private until resubmission.`}>
    <Link to="/cdsdac/clerk-inbox" className="text-sm font-semibold text-indigo-600">← Report Inbox</Link><DemoStatus value={report.status} /><DemoNotice message={message} /><DemoNotice error message={error} /><ScenarioGuide report={report} />
    <ReportFigures figures={shown.figures} /><section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Local quarterly summary</h2><p className="whitespace-pre-line text-sm text-slate-600">{shown.narrative}</p>{report.correctionNote && <p className="whitespace-pre-line text-sm text-amber-800">Latest district correction: {report.correctionNote}</p>}{shown.responseNote && <p className="whitespace-pre-line text-sm text-indigo-800">Local clerk response: {shown.responseNote}</p>}</section>
    {['Submitted', 'Resubmitted'].includes(report.status) && <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"><DemoField label="District correction or receipt note"><textarea rows={3} className={demoControl} value={note} onChange={event => setNote(event.target.value)} /></DemoField><p className="text-xs text-slate-500">A correction request requires a note. Marking received changes the shared report status.</p><div className="flex flex-wrap justify-end gap-3"><ActionButton className={demoSecondary} onClick={() => review('correction')}>Request correction</ActionButton><ActionButton className={demoButton} onClick={() => review('received')}>Mark report received</ActionButton></div></section>}
    <ReportHistory report={shown} renderEntry={entry => entry.figures && <details className="mt-2"><summary className="cursor-pointer text-xs font-semibold text-indigo-600">Figures saved with this submission</summary><div className="mt-3"><ReportFigures figures={entry.figures} /></div></details>} />
  </DemoPage>
}

export function MembershipStatistics() {
  const state = useDemo()
  const quarter = quarterForPeriod(state.session.periodId)
  const rows = state.membershipStatistics
  const total = key => rows.reduce((sum, row) => sum + Number(row[key] || 0), 0)
  return <DemoPage title="Membership Statistics" description={`Live, register-derived congregation aggregates for ${quarterLabel(quarter)}. These are separate from saved quarterly report snapshots; no personal member details are displayed.`}>
    <DemoStats items={[["Registered members", total('registeredMembers')], ['Active registered members', total('activeMembers')], ['Baptisms recorded this quarter', total('baptisms')], ['Congregations', rows.length]]} />
    <DemoTable headings={['Congregation', 'Registered members', 'Active', 'Inactive', 'Baptisms']}>{rows.map(row => <tr key={row.churchId}><td className="px-5 py-4 font-semibold">{row.churchName}</td>{['registeredMembers', 'activeMembers', 'inactiveMembers', 'baptisms'].map(key => <td key={key} className="px-5 py-4">{row[key]}</td>)}</tr>)}</DemoTable>
    <p className="text-xs leading-relaxed text-slate-500">Registered counts use membership records through quarter-end. Baptism event totals are reported separately and do not automatically alter membership.</p>
  </DemoPage>
}
export function DistrictReports() {
  const state = useDemo()
  const quarter = quarterForPeriod(state.session.periodId)
  const compiled = state.clerkCompilation
  const [preview, setPreview] = useState(false)
  const missing = compiled.rows.filter(row => !row.included)
  return <DemoPage title="District Reports" description={`Compiled quarterly preview for ${quarterLabel(quarter)}. Only received report snapshots are included; no individual member data is included.`} actions={<ActionButton className={demoButton} onClick={() => setPreview(true)}>Preview compiled district report</ActionButton>}>
    <DemoStats items={[["Received congregation reports", compiled.coverage], ['Congregations not yet received', missing.length]]} />
    <DemoTable headings={['Congregation coverage', 'Report status', 'Included in preview']}>{compiled.rows.map(row => <tr key={row.churchId}><td className="px-5 py-4 font-semibold">{row.churchName}</td><td className="px-5 py-4">{row.status === 'Received' ? <DemoStatus value={row.status} /> : row.status}</td><td className="px-5 py-4">{row.included ? 'Yes — submitted snapshot' : 'No'}</td></tr>)}</DemoTable>
    {missing.length > 0 && <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Not included: {missing.map(row => row.churchName).join(', ')}. Reports must be received before they are included.</p>}
    {preview && <section aria-label="Compiled district report preview" className="space-y-5 rounded-xl border border-indigo-200 bg-indigo-50 p-5"><div><h2 className="text-xl font-bold text-indigo-900">Compiled district report — {quarterLabel(quarter)}</h2><p className="mt-2 text-xs text-indigo-800">Preview of the district report compiled from received congregation report snapshots.</p></div>{compiled.rows.some(row => row.included) ? <><ReportFigures figures={compiled.totals} /><DemoTable headings={['Included congregation', 'Registered', 'Baptisms', 'Recorded services', 'Attendance total']}>{compiled.rows.filter(row => row.included).map(row => <tr key={row.churchId}><td className="px-5 py-4 font-semibold">{row.churchName}</td>{['registeredMembers', 'baptisms', 'attendanceSessions', 'attendanceTotal'].map(key => <td key={key} className="px-5 py-4">{row.figures[key]}</td>)}</tr>)}</DemoTable><p className="text-xs text-indigo-900">District average per recorded service: {compiled.average}. Calculated from summed attendance divided by summed services.</p></> : <DemoEmpty text="No received reports are available to compile for this quarter." />}</section>}
  </DemoPage>
}
