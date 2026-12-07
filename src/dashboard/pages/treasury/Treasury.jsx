import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import ReportHistory from '../../components/ReportHistory'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { churchName, demoReportingPeriods } from '../../demo/demoData'
import { consolidatedTreasuryReport, treasuryFigureLabels, treasuryFigures, treasuryReportStatuses, treasuryReportView } from '../../demo/treasuryModel'
import { demoButton, demoControl, demoSecondary, money } from '../../demo/demoUiUtils'

const periodLabel = periodId => demoReportingPeriods.find(period => period.id === periodId)?.label || periodId

function TreasuryFigureCards({ figures }) {
  return <dl className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(treasuryFigureLabels).map(([key, label]) => <div key={key}><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-1 text-xl font-semibold">{['receipts', 'expenses', 'balance'].includes(key) ? money(figures[key]) : figures[key]}</dd></div>)}</dl>
}

function PeriodSummary({ periodId }) {
  return <p className="rounded-lg bg-indigo-50 p-4 text-sm text-indigo-900">Reporting period: <strong>{periodLabel(periodId)}</strong>. Change the reporting period in the dashboard header to view another period’s records.</p>
}

function TreasuryEntryForm({ kind, onClose }) {
  const { session } = useDemo()
  const [value, setValue] = useState({ churchId: session.churchId, kind, category: '', amount: '', date: `${session.periodId}-05`, reference: '', giver: '', note: '' })
  const [error, setError] = useState('')
  return <DemoDialog title={`Add sample ${kind.toLowerCase()}`} onClose={() => onClose()}><form className="space-y-5" onSubmit={event => {
    event.preventDefault()
    try { dispatchDemo({ type: 'treasury.entry.save', value }); onClose(true) } catch (cause) { setError(cause.message) }
  }}>
    <DemoNotice message={error} error />
    <p className="text-sm text-slate-500">Fictional Ghana cedi entry only. No money is collected or transferred.</p>
    <DemoField label={kind === 'Receipt' ? 'Giving category' : 'Expense category'}><input required className={demoControl} value={value.category} onChange={event => setValue({ ...value, category: event.target.value })} placeholder={kind === 'Receipt' ? 'Sample tithe or offering' : 'Sample programme supplies'} /></DemoField>
    {kind === 'Receipt' && <DemoField label="Fictional giver or anonymous sample label"><input required className={demoControl} value={value.giver} onChange={event => setValue({ ...value, giver: event.target.value })} placeholder="Sample Member 013 or Anonymous sample" /></DemoField>}
    <div className="grid gap-4 sm:grid-cols-2"><DemoField label="Amount (GHS)"><input required type="number" min="0.01" step="0.01" className={demoControl} value={value.amount} onChange={event => setValue({ ...value, amount: event.target.value })} /></DemoField><DemoField label="Date in selected period"><input required type="date" className={demoControl} value={value.date} onChange={event => setValue({ ...value, date: event.target.value })} /></DemoField></div>
    <DemoField label="Sample reference"><input className={demoControl} value={value.reference} onChange={event => setValue({ ...value, reference: event.target.value })} /></DemoField>
    <DemoField label="Note"><textarea className={demoControl} value={value.note} onChange={event => setValue({ ...value, note: event.target.value })} /></DemoField>
    <div className="flex justify-end gap-3"><button type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</button><button className={demoButton}>Save sample {kind.toLowerCase()}</button></div>
  </form></DemoDialog>
}

export function LocalTreasuryOverview() {
  const state = useDemo()
  const figures = treasuryFigures(state, state.session.churchId, state.session.periodId)
  const report = state.treasuryReports.find(row => row.churchId === state.session.churchId && row.periodId === state.session.periodId)
  return <DemoPage title="Local Church Treasurer overview" description={`${churchName(state.session.churchId, state)} · fictional treasury records in Ghana cedis.`} actions={<Link className={demoButton} to={`/cdsdac/treasury-reports/${report?.id || 'new'}`}>{report ? 'Open treasury report' : 'Prepare treasury report'}</Link>}>
    <PeriodSummary periodId={state.session.periodId} />
    <TreasuryFigureCards figures={figures} />
    <div className="grid gap-5 lg:grid-cols-2"><section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">Treasury workspace</h2><div className="flex flex-wrap gap-3">{[['Receipts and Giving', 'treasury-receipts'], ['Expenses', 'treasury-expenses'], ['Supporting Documents', 'treasury-documents'], ['Treasury Reports', 'treasury-reports']].map(([label, path]) => <Link key={path} to={`/cdsdac/${path}`} className={demoSecondary}>{label}</Link>)}</div><p className="text-xs text-slate-500">Individual sample giving details are visible only in this local treasurer demo.</p></section><section className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-6"><h2 className="text-lg font-bold text-indigo-900">Treasury report status</h2>{report ? <><DemoStatus value={report.status} />{report.status === 'Correction requested' && <p className="text-sm text-amber-900"><strong>District note:</strong> {report.correctionNote}</p>}</> : <p className="text-sm">No report has been prepared for this period.</p>}<p className="text-xs text-indigo-800">Submit locally, switch to District Treasury Officer to view the inbox, then return to review any note.</p></section></div>
  </DemoPage>
}

function LocalTreasuryEntries({ kind }) {
  const state = useDemo()
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')
  const receipts = kind === 'Receipt'
  const rows = state.treasuryEntries.filter(row => row.churchId === state.session.churchId && row.kind === kind && row.date.startsWith(state.session.periodId)).slice().sort((a, b) => b.date.localeCompare(a.date))
  const total = rows.reduce((sum, row) => sum + row.amount, 0)
  return <DemoPage title={receipts ? 'Receipts and Giving' : 'Expenses'} description={`${receipts ? 'Receipt records and individual fictional giving entries' : 'Fictional expenditure records'} for ${churchName(state.session.churchId, state)}.`} actions={<button className={demoButton} onClick={() => setAdding(true)}>Add sample {kind.toLowerCase()}</button>}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[receipts ? 'Receipt entries' : 'Expense entries', rows.length], [receipts ? 'Receipts total' : 'Expenses total', money(total)]]} />
    {rows.length ? <DemoTable headings={receipts ? ['Date', 'Giver', 'Giving category', 'Reference', 'Amount (GHS)'] : ['Date', 'Expense category', 'Reference', 'Note', 'Amount (GHS)']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4">{row.date}</td>{receipts ? <><td className="px-5 py-4 font-medium">{row.giver}</td><td className="px-5 py-4">{row.category}</td><td className="px-5 py-4">{row.reference}</td><td className="px-5 py-4 font-semibold">{money(row.amount)}</td></> : <><td className="px-5 py-4 font-medium">{row.category}</td><td className="px-5 py-4">{row.reference}</td><td className="max-w-xs whitespace-normal px-5 py-4 text-slate-500">{row.note}</td><td className="px-5 py-4 font-semibold">{money(row.amount)}</td></>}</tr>)}</DemoTable> : <DemoEmpty text={`No ${receipts ? 'receipt' : 'expense'} entries for this congregation in the selected period.`} />}
    {adding && <TreasuryEntryForm kind={kind} onClose={saved => { setAdding(false); if (saved) setMessage(`Sample ${kind.toLowerCase()} saved. Treasury report totals now use the updated ledger.`) }} />}
    <DemoNotice message={message} />
  </DemoPage>
}
export function ReceiptsAndGiving() { return <LocalTreasuryEntries kind="Receipt" /> }
export function TreasuryExpenses() { return <LocalTreasuryEntries kind="Expense" /> }

export function SupportingDocuments() {
  const state = useDemo()
  const documents = state.treasuryDocuments.filter(row => row.churchId === state.session.churchId && row.periodId === state.session.periodId).slice().sort((a, b) => b.date.localeCompare(a.date))
  return <DemoPage title="Supporting Documents" description={`Fictional document register for ${churchName(state.session.churchId, state)}. These are sample references, not uploaded files.`}>
    <PeriodSummary periodId={state.session.periodId} />
    {documents.length ? <DemoTable headings={['Date', 'Document', 'Category', 'Reference', 'Related amount', 'Sample status']}>{documents.map(row => <tr key={row.id}><td className="px-5 py-4">{row.date}</td><td className="px-5 py-4 font-medium">{row.title}<p className="mt-1 whitespace-normal text-xs text-slate-500">{row.note}</p></td><td className="px-5 py-4">{row.category}</td><td className="px-5 py-4">{row.reference}</td><td className="px-5 py-4">{money(row.amount)}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td></tr>)}</DemoTable> : <DemoEmpty text="No sample documents are listed for this congregation in the selected period." />}
  </DemoPage>
}

function LocalTreasuryReportEditor({ report, periodId }) {
  const state = useDemo()
  const navigate = useNavigate()
  const [value, setValue] = useState(() => report || { churchId: state.session.churchId, periodId, summary: '', responseNote: '' })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const submit = event => {
    event.preventDefault()
    const isSubmit = event.nativeEvent.submitter?.value === 'submit'
    try {
      const reportId = report?.id || crypto.randomUUID()
      dispatchDemo({ type: 'treasury.report.save', value, submit: isSubmit, id: reportId })
      setError('')
      setMessage(isSubmit ? 'Treasury report submitted to the shared district inbox.' : 'Treasury report draft saved in this browser.')
      if (!report) navigate(`/cdsdac/treasury-reports/${reportId}`, { replace: true })
    } catch (cause) { setError(cause.message) }
  }
  const figures = treasuryFigures(state, value.churchId, value.periodId)
  return <form className="space-y-6" onSubmit={submit}>
    <DemoNotice error message={error} /><DemoNotice message={message} />
    {report?.correctionNote && <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><h2 className="font-bold">District review note</h2><p className="mt-2 whitespace-pre-line">{report.correctionNote}</p></div>}
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><div><h2 className="font-bold">Treasury totals · {periodLabel(value.periodId)}</h2><p className="mt-2 text-xs text-slate-500">Totals are calculated from the selected congregation’s sample receipt, expense and document records. Individual giving details are not part of the district report.</p></div><TreasuryFigureCards figures={figures} />
      <DemoField label="Treasury summary"><textarea required rows={4} className={demoControl} value={value.summary} onChange={event => setValue({ ...value, summary: event.target.value })} /></DemoField>
      {report?.status === 'Correction requested' && <DemoField label="Response to district review note"><textarea required rows={3} className={demoControl} value={value.responseNote || ''} onChange={event => setValue({ ...value, responseNote: event.target.value })} /></DemoField>}
      <p className="text-xs text-slate-500">Save a draft before leaving. Submitting shares the totals and summary with the District Treasury Officer.</p>
      <div className="flex flex-wrap justify-end gap-3"><button value="draft" formNoValidate className={demoSecondary}>Save treasury draft</button><button value="submit" className={demoButton}>{report?.status === 'Correction requested' ? 'Resubmit treasury report' : 'Submit treasury report'}</button></div>
    </section>
  </form>
}

function TreasuryScenario({ report, district }) {
  const state = useDemo()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const switchRole = () => {
    const role = district ? 'local-treasurer' : 'district-treasury'
    try {
      dispatchDemo({ type: 'session', value: { role, churchId: report.churchId, periodId: report.periodId } })
      navigate(`/cdsdac/${district ? 'treasury-reports' : 'treasury-inbox'}/${report.id}`)
      setError('')
    } catch (cause) { setError(cause.message) }
  }
  return <aside className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-sm text-indigo-900"><h2 className="font-bold">Shared treasury report demo</h2><p>Prepare and submit locally, switch to the District Treasury Officer to see the same submission in the inbox, then return locally to review feedback or status.</p><p className="text-xs">Current: <strong>{report.status}</strong> · {churchName(report.churchId, state)} · {periodLabel(report.periodId)}. Submitted totals remain shared across role previews.</p>{(district || report.status !== 'Draft') && <button className={demoSecondary} onClick={switchRole}>{district ? 'Preview Local Church Treasurer' : 'Preview District Treasury Officer'}</button>}<DemoNotice error message={error} /></aside>
}

export function LocalTreasuryReports() {
  const state = useDemo()
  const reports = state.treasuryReports.filter(report => report.churchId === state.session.churchId)
  const current = reports.find(report => report.periodId === state.session.periodId)
  return <DemoPage title="Treasury Reports" description={`Treasury report status and submission history for ${churchName(state.session.churchId, state)}.`} actions={<Link className={demoButton} to={`/cdsdac/treasury-reports/${current?.id || 'new'}`}>{current ? 'Open current treasury report' : 'Prepare treasury report'}</Link>}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Reports saved`, reports.length], ['Awaiting district review', reports.filter(row => ['Submitted', 'Resubmitted'].includes(row.status)).length], ['Corrections requested', reports.filter(row => row.status === 'Correction requested').length], ['Received', reports.filter(row => row.status === 'Received').length]]} />
    {reports.length ? <DemoTable headings={['Reporting period', 'Status', 'Submissions', 'Action']}>{reports.slice().sort((a, b) => b.periodId.localeCompare(a.periodId)).map(report => <tr key={report.id}><td className="px-5 py-4 font-semibold">{periodLabel(report.periodId)}</td><td className="px-5 py-4"><DemoStatus value={report.status} /></td><td className="px-5 py-4">{report.submissionCount}</td><td className="px-5 py-4"><Link className="font-semibold text-indigo-600" to={`/cdsdac/treasury-reports/${report.id}`}>Open report</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No treasury report is available for this congregation." />}
  </DemoPage>
}

export function LocalTreasuryReportDetail() {
  const { id } = useParams()
  const state = useDemo()
  const periodId = state.session.periodId
  const existing = state.treasuryReports.find(report => report.churchId === state.session.churchId && (id === 'new' ? report.periodId === periodId : report.id === id))
  if (id === 'new' && existing) return <DemoPage title="Treasury report already exists" description="Edit the saved report for this period."><Link className={demoButton} to={`/cdsdac/treasury-reports/${existing.id}`}>Open existing report</Link></DemoPage>
  if (id !== 'new' && !existing) return <DemoPage title="Treasury report unavailable" description="This report is outside the selected congregation or no longer exists."><Link className={demoSecondary} to="/cdsdac/treasury-reports">Back to treasury reports</Link></DemoPage>
  const editable = !existing || ['Draft', 'Correction requested'].includes(existing.status)
  return <DemoPage title="Treasury report" description={`${churchName(state.session.churchId, state)} · ${periodLabel(existing?.periodId || periodId)}.`}>
    <Link className="text-sm font-semibold text-indigo-600" to="/cdsdac/treasury-reports">← Treasury Reports</Link>
    {existing && <><DemoStatus value={existing.status} /><TreasuryScenario report={existing} district={false} /></>}
    {editable ? <LocalTreasuryReportEditor key={existing?.id || periodId} report={existing} periodId={periodId} /> : <><TreasuryFigureCards figures={existing.figures} /><section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Submitted summary</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{existing.summary}</p>{existing.correctionNote && <p className="mt-3 whitespace-pre-line text-sm text-amber-800">District review note: {existing.correctionNote}</p>}{existing.responseNote && <p className="mt-3 whitespace-pre-line text-sm text-indigo-800">Local treasurer response: {existing.responseNote}</p>}</section></>}
    {existing && <ReportHistory report={existing} />}
  </DemoPage>
}

function DistrictTreasuryOverview() {
  const state = useDemo()
  const reports = state.treasuryReports.filter(report => report.periodId === state.session.periodId && report.status !== 'Draft').map(treasuryReportView)
  const totals = reports.reduce((sum, report) => ({
    receipts: sum.receipts + report.figures.receipts,
    expenses: sum.expenses + report.figures.expenses,
    balance: sum.balance + report.figures.balance,
  }), { receipts: 0, expenses: 0, balance: 0 })
  return <DemoPage title="District Treasury Officer overview" description={`Submitted treasury totals by congregation for ${periodLabel(state.session.periodId)}. Individual giving entries remain in the local demo.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Reports submitted`, reports.length], ['Submitted receipts', money(totals.receipts)], ['Submitted expenses', money(totals.expenses)], ['Submitted net balance', money(totals.balance)]]} />
    <div className="flex flex-wrap gap-3"><Link className={demoSecondary} to="/cdsdac/treasury-summaries">Congregation Summaries</Link><Link className={demoSecondary} to="/cdsdac/treasury-inbox">Report Inbox</Link><Link className={demoSecondary} to="/cdsdac/consolidated-reports">Consolidated Reports</Link></div>
    <TreasurySummaryTable state={state} periodId={state.session.periodId} />
  </DemoPage>
}
export { DistrictTreasuryOverview }

function TreasurySummaryTable({ state, periodId }) {
  const rows = state.congregations.map(church => ({ church, report: treasuryReportView(state.treasuryReports.find(row => row.churchId === church.id && row.periodId === periodId)) }))
  return <DemoTable headings={['Congregation', 'Receipts', 'Expenses', 'Net balance', 'Report status']}>{rows.map(({ church, report }) => <tr key={church.id}><td className="px-5 py-4 font-semibold">{church.name}</td>{report && report.status !== 'Draft' ? <><td className="px-5 py-4">{money(report.figures.receipts)}</td><td className="px-5 py-4">{money(report.figures.expenses)}</td><td className="px-5 py-4 font-semibold">{money(report.figures.balance)}</td></> : <><td className="px-5 py-4">—</td><td className="px-5 py-4">—</td><td className="px-5 py-4">—</td></>}<td className="px-5 py-4">{report ? <DemoStatus value={report.status} /> : 'Not submitted'}</td></tr>)}</DemoTable>
}

export function CongregationSummaries() {
  const state = useDemo()
  const reports = state.treasuryReports.filter(report => report.periodId === state.session.periodId && report.status !== 'Draft')
  const totals = reports.reduce((sum, report) => ({
    receipts: sum.receipts + report.figures.receipts,
    expenses: sum.expenses + report.figures.expenses,
    balance: sum.balance + report.figures.balance,
  }), { receipts: 0, expenses: 0, balance: 0 })
  return <DemoPage title="Congregation Summaries" description={`Submitted totals by congregation for ${periodLabel(state.session.periodId)}. Report figures are saved snapshots; no individual giving is displayed.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Submitted congregations`, `${reports.length} / ${state.congregations.length}`], ['Submitted receipts', money(totals.receipts)], ['Submitted expenses', money(totals.expenses)], ['Submitted net balance', money(totals.balance)]]} />
    <TreasurySummaryTable state={state} periodId={state.session.periodId} />
  </DemoPage>
}

export function TreasuryReportInbox() {
  const state = useDemo()
  const [status, setStatus] = useState('')
  const reports = state.treasuryReports.filter(report => report.periodId === state.session.periodId && report.status !== 'Draft').map(treasuryReportView)
  const rows = reports.filter(report => !status || report.status === status)
  return <DemoPage title="Treasury Report Inbox" description={`Submitted congregation treasury reports for ${periodLabel(state.session.periodId)}. Review notes and report totals are shared with each local treasurer.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Submitted / resubmitted`, reports.filter(row => ['Submitted', 'Resubmitted'].includes(row.status)).length], ['Corrections requested', reports.filter(row => row.status === 'Correction requested').length], ['Received', reports.filter(row => row.status === 'Received').length]]} />
    <select aria-label="Filter treasury report status" className={`${demoControl} max-w-64`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All report statuses</option>{treasuryReportStatuses.filter(item => item !== 'Draft').map(item => <option key={item}>{item}</option>)}</select>
    {rows.length ? <DemoTable headings={['Congregation', 'Period', 'Receipts', 'Expenses', 'Net balance', 'Status', 'Action']}>{rows.map(report => <tr key={report.id}><td className="px-5 py-4 font-semibold">{churchName(report.churchId, state)}</td><td className="px-5 py-4">{periodLabel(report.periodId)}</td><td className="px-5 py-4">{money(report.figures.receipts)}</td><td className="px-5 py-4">{money(report.figures.expenses)}</td><td className="px-5 py-4">{money(report.figures.balance)}</td><td className="px-5 py-4"><DemoStatus value={report.status} /></td><td className="px-5 py-4"><Link className="font-semibold text-indigo-600" to={`/cdsdac/treasury-inbox/${report.id}`}>Review report</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No submitted treasury reports match this period and status." />}
  </DemoPage>
}

export function TreasuryReportReview() {
  const { id } = useParams()
  const state = useDemo()
  const report = state.treasuryReports.find(row => row.id === id && row.status !== 'Draft')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  if (!report) return <DemoPage title="Treasury report unavailable" description="This report has not been submitted or does not exist."><Link className={demoSecondary} to="/cdsdac/treasury-inbox">Return to inbox</Link></DemoPage>
  const shown = treasuryReportView(report)
  const review = outcome => {
    try {
      dispatchDemo({ type: 'treasury.report.review', reportId: report.id, outcome, note })
      setError('')
      setMessage(outcome === 'correction' ? 'Review note sent to the local treasurer.' : 'Treasury report marked received.')
    } catch (cause) { setError(cause.message) }
  }
  return <DemoPage title="Treasury report review" description={`${churchName(report.churchId, state)} · ${periodLabel(report.periodId)}. District view contains submitted totals, never individual giving entries.`}>
    <Link className="text-sm font-semibold text-indigo-600" to="/cdsdac/treasury-inbox">← Report Inbox</Link><DemoStatus value={report.status} /><DemoNotice message={message} /><DemoNotice error message={error} /><TreasuryScenario report={report} district />
    <TreasuryFigureCards figures={shown.figures} />
    <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Local treasury summary</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{shown.summary}</p>{report.correctionNote && <p className="mt-3 whitespace-pre-line text-sm text-amber-800"><strong>Review note:</strong> {report.correctionNote}</p>}{shown.responseNote && <p className="mt-3 whitespace-pre-line text-sm text-indigo-800"><strong>Local treasurer response:</strong> {shown.responseNote}</p>}</section>
    {['Submitted', 'Resubmitted'].includes(report.status) && <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"><DemoField label="District review note"><textarea rows={3} className={demoControl} value={note} onChange={event => setNote(event.target.value)} /></DemoField><p className="text-xs text-slate-500">Requesting a correction requires a note. Marking a report received updates its shared status.</p><div className="flex flex-wrap justify-end gap-3"><button className={demoSecondary} onClick={() => review('correction')}>Request correction</button><button className={demoButton} onClick={() => review('received')}>Mark report received</button></div></section>}
    <ReportHistory report={shown} />
  </DemoPage>
}

export function ConsolidatedReports() {
  const state = useDemo()
  const compiled = consolidatedTreasuryReport(state, state.session.periodId)
  return <DemoPage title="Consolidated Reports" description={`Consolidated treasury preview for ${periodLabel(state.session.periodId)}. Figures sum each congregation’s latest submitted snapshot; drafts are excluded.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Submitted congregation reports`, `${compiled.included.length} / ${compiled.rows.length}`], ['Total receipts', money(compiled.totals.receipts)], ['Total expenses', money(compiled.totals.expenses)], ['Net balance', money(compiled.totals.balance)]]} />
    <p className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">Preview only. Totals are calculated from submitted report snapshots and are consistent with the congregation summary for this period.</p>
    <TreasurySummaryTable state={state} periodId={state.session.periodId} />
    {compiled.included.length ? <section aria-label="Consolidated treasury report preview" className="space-y-5 rounded-xl border border-indigo-200 bg-indigo-50 p-5"><div><h2 className="text-xl font-bold text-indigo-900">Consolidated treasury report · {periodLabel(state.session.periodId)}</h2><p className="mt-2 text-xs text-indigo-800">Fictional district totals in Ghana cedis. No report is filed, sent or published.</p></div><TreasuryFigureCards figures={compiled.totals} /><DemoTable headings={['Congregation', 'Receipts', 'Expenses', 'Net balance', 'Status']}>{compiled.included.map(({ church, report }) => <tr key={church.id}><td className="px-5 py-4 font-semibold">{church.name}</td><td className="px-5 py-4">{money(report.figures.receipts)}</td><td className="px-5 py-4">{money(report.figures.expenses)}</td><td className="px-5 py-4">{money(report.figures.balance)}</td><td className="px-5 py-4"><DemoStatus value={report.status} /></td></tr>)}</DemoTable></section> : <DemoEmpty text="No submitted reports are available for this period." />}
  </DemoPage>
}
