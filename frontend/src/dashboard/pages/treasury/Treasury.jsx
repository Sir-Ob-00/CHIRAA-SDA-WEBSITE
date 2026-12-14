import { ActionButton, ActionForm } from '../../components/ActionControls'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import ReportHistory from '../../components/ReportHistory'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { churchName } from '../../demo/demoData'
import { treasuryFigureLabels, treasuryFigures, treasuryReportStatuses, treasuryReportView } from '../../demo/treasuryModel'
import { demoButton, demoControl, demoSecondary, money } from '../../demo/demoUiUtils'

const periodLabel = (periodId, state) => state.reportingPeriods.find(period => period.id === periodId)?.label || periodId

function TreasuryFigureCards({ figures }) {
  return <dl className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(treasuryFigureLabels).map(([key, label]) => <div key={key}><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-1 text-xl font-semibold">{['receipts', 'expenses', 'balance'].includes(key) ? money(figures[key]) : figures[key]}</dd></div>)}</dl>
}

function PeriodSummary({ periodId }) {
  const state = useDemo()
  return <p className="rounded-lg bg-indigo-50 p-4 text-sm text-indigo-900">Reporting period: <strong>{periodLabel(periodId, state)}</strong>. Change the reporting period in the dashboard header to view another period’s records.</p>
}

function TreasuryEntryForm({ kind, onClose }) {
  const { session } = useDemo()
  const [value, setValue] = useState({ churchId: session.churchId, kind, category: '', amount: '', date: `${session.periodId}-05`, reference: '', giver: '', note: '' })
  const [error, setError] = useState('')
  return <DemoDialog title={`Add ${kind.toLowerCase()}`} onClose={() => onClose()}><ActionForm className="space-y-5" onSubmit={async event => {
    event.preventDefault()
    const saved = await dispatchDemo({ type: 'treasury.entry.save', value })
    if (!saved) { setError('Unable to save the treasury entry. Check your access and try again.'); return }
    onClose(true)
  }}>
    <DemoNotice message={error} error />
    <p className="text-sm text-slate-500">Record the transaction in Ghana cedis. Saving this entry does not initiate a payment.</p>
    <DemoField label={kind === 'Receipt' ? 'Giving category' : 'Expense category'}><input required className={demoControl} value={value.category} onChange={event => setValue({ ...value, category: event.target.value })} /></DemoField>
    {kind === 'Receipt' && <DemoField label="Giver or anonymous label"><input required className={demoControl} value={value.giver} onChange={event => setValue({ ...value, giver: event.target.value })} /></DemoField>}
    <div className="grid gap-4 sm:grid-cols-2"><DemoField label="Amount (GHS)"><input required type="number" min="0.01" step="0.01" className={demoControl} value={value.amount} onChange={event => setValue({ ...value, amount: event.target.value })} /></DemoField><DemoField label="Date in selected period"><input required type="date" className={demoControl} value={value.date} onChange={event => setValue({ ...value, date: event.target.value })} /></DemoField></div>
    <DemoField label="Reference"><input className={demoControl} value={value.reference} onChange={event => setValue({ ...value, reference: event.target.value })} /></DemoField>
    <DemoField label="Note"><textarea className={demoControl} value={value.note} onChange={event => setValue({ ...value, note: event.target.value })} /></DemoField>
    <div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</ActionButton><ActionButton className={demoButton}>Save {kind.toLowerCase()}</ActionButton></div>
  </ActionForm></DemoDialog>
}

export function LocalTreasuryOverview() {
  const state = useDemo()
  const figures = treasuryFigures(state, state.session.churchId, state.session.periodId)
  const report = state.treasuryReports.find(row => row.churchId === state.session.churchId && row.periodId === state.session.periodId)
  return <DemoPage title="Local Church Treasurer overview" description={`${churchName(state.session.churchId, state)} · treasury records in Ghana cedis.`} actions={<Link className={demoButton} to={`/cdsdac/treasury-reports/${report?.id || 'new'}`}>{report ? 'Open treasury report' : 'Prepare treasury report'}</Link>}>
    <PeriodSummary periodId={state.session.periodId} />
    <TreasuryFigureCards figures={figures} />
    <div className="grid gap-5 lg:grid-cols-2"><section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">Treasury workspace</h2><div className="flex flex-wrap gap-3">{[['Receipts and Giving', 'treasury-receipts'], ['Expenses', 'treasury-expenses'], ['Supporting Documents', 'treasury-documents'], ['Treasury Reports', 'treasury-reports']].map(([label, path]) => <Link key={path} to={`/cdsdac/${path}`} className={demoSecondary}>{label}</Link>)}</div><p className="text-xs text-slate-500">Individual giving details are visible only to authorized local treasury accounts.</p></section><section className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-6"><h2 className="text-lg font-bold text-indigo-900">Treasury report status</h2>{report ? <><DemoStatus value={report.status} />{report.status === 'Correction requested' && <p className="text-sm text-amber-900"><strong>District note:</strong> {report.correctionNote}</p>}</> : <p className="text-sm">No report has been prepared for this period.</p>}<p className="text-xs text-indigo-800">Submitted reports are shared with the District Treasury Officer for review.</p></section></div>
  </DemoPage>
}

function LocalTreasuryEntries({ kind }) {
  const state = useDemo()
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')
  const receipts = kind === 'Receipt'
  const rows = state.treasuryEntries.filter(row => row.churchId === state.session.churchId && row.kind === kind && row.date.startsWith(state.session.periodId)).slice().sort((a, b) => b.date.localeCompare(a.date))
  const total = rows.reduce((sum, row) => sum + Number(row.amount), 0)
  return <DemoPage title={receipts ? 'Receipts and Giving' : 'Expenses'} description={`${receipts ? 'Receipt records and individual giving entries' : 'Expenditure records'} for ${churchName(state.session.churchId, state)}.`} actions={<ActionButton className={demoButton} onClick={() => setAdding(true)}>Add {kind.toLowerCase()}</ActionButton>}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[receipts ? 'Receipt entries' : 'Expense entries', rows.length], [receipts ? 'Receipts total' : 'Expenses total', money(total)]]} />
    {rows.length ? <DemoTable headings={receipts ? ['Date', 'Giver', 'Giving category', 'Reference', 'Amount (GHS)'] : ['Date', 'Expense category', 'Reference', 'Note', 'Amount (GHS)']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4">{row.date}</td>{receipts ? <><td className="px-5 py-4 font-medium">{row.giver}</td><td className="px-5 py-4">{row.category}</td><td className="px-5 py-4">{row.reference}</td><td className="px-5 py-4 font-semibold">{money(row.amount)}</td></> : <><td className="px-5 py-4 font-medium">{row.category}</td><td className="px-5 py-4">{row.reference}</td><td className="max-w-xs whitespace-normal px-5 py-4 text-slate-500">{row.note}</td><td className="px-5 py-4 font-semibold">{money(row.amount)}</td></>}</tr>)}</DemoTable> : <DemoEmpty text={`No ${receipts ? 'receipt' : 'expense'} entries for this congregation in the selected period.`} />}
    {adding && <TreasuryEntryForm kind={kind} onClose={saved => { setAdding(false); if (saved) setMessage(`${kind} saved. Treasury report totals now use the updated ledger.`) }} />}
    <DemoNotice message={message} />
  </DemoPage>
}
export function ReceiptsAndGiving() { return <LocalTreasuryEntries kind="Receipt" /> }
export function TreasuryExpenses() { return <LocalTreasuryEntries kind="Expense" /> }

export function SupportingDocuments() {
  const state = useDemo()
  const documents = state.treasuryDocuments.filter(row => row.churchId === state.session.churchId && row.periodId === state.session.periodId).slice().sort((a, b) => b.date.localeCompare(a.date))
  return <DemoPage title="Supporting Documents" description={`Supporting-document register for ${churchName(state.session.churchId, state)}.`}>
    <PeriodSummary periodId={state.session.periodId} />
    {documents.length ? <DemoTable headings={['Date', 'Document', 'Category', 'Reference', 'Related amount', 'Status']}>{documents.map(row => <tr key={row.id}><td className="px-5 py-4">{row.date}</td><td className="px-5 py-4 font-medium">{row.title}<p className="mt-1 whitespace-normal text-xs text-slate-500">{row.note}</p></td><td className="px-5 py-4">{row.category}</td><td className="px-5 py-4">{row.reference}</td><td className="px-5 py-4">{money(row.amount)}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td></tr>)}</DemoTable> : <DemoEmpty text="No documents are listed for this congregation in the selected period." />}
  </DemoPage>
}

function LocalTreasuryReportEditor({ report, periodId }) {
  const state = useDemo()
  const navigate = useNavigate()
  const [value, setValue] = useState(() => report || { churchId: state.session.churchId, periodId, summary: '', responseNote: '' })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const submit = async event => {
    event.preventDefault()
    const isSubmit = event.nativeEvent.submitter?.value === 'submit'
    const saved = await dispatchDemo({ type: 'treasury.report.save', value, submit: isSubmit, id: report?.id })
    if (!saved) { setError('Unable to save the treasury report. Check your access and try again.'); return }
    setError('')
    setMessage(isSubmit ? 'Treasury report submitted to the district inbox.' : 'Treasury report draft saved.')
    if (!report) navigate(`/cdsdac/treasury-reports/${saved.id}`, { replace: true })
  }
  const figures = treasuryFigures(state, value.churchId, value.periodId)
  return <ActionForm className="space-y-6" onSubmit={submit}>
    <DemoNotice error message={error} /><DemoNotice message={message} />
    {report?.correctionNote && <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><h2 className="font-bold">District review note</h2><p className="mt-2 whitespace-pre-line">{report.correctionNote}</p></div>}
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><div><h2 className="font-bold">Treasury totals · {periodLabel(value.periodId, state)}</h2><p className="mt-2 text-xs text-slate-500">Totals are calculated from the selected congregation’s receipt, expense and document records. Individual giving details are not part of the district report.</p></div><TreasuryFigureCards figures={figures} />
      <DemoField label="Treasury summary"><textarea required rows={4} className={demoControl} value={value.summary} onChange={event => setValue({ ...value, summary: event.target.value })} /></DemoField>
      {report?.status === 'Correction requested' && <DemoField label="Response to district review note"><textarea required rows={3} className={demoControl} value={value.responseNote || ''} onChange={event => setValue({ ...value, responseNote: event.target.value })} /></DemoField>}
      <p className="text-xs text-slate-500">Save a draft before leaving. Submitting shares the totals and summary with the District Treasury Officer.</p>
      <div className="flex flex-wrap justify-end gap-3"><ActionButton value="draft" className={demoSecondary}>Save treasury draft</ActionButton><ActionButton value="submit" className={demoButton}>{report?.status === 'Correction requested' ? 'Resubmit treasury report' : 'Submit treasury report'}</ActionButton></div>
    </section>
  </ActionForm>
}

export function LocalTreasuryReports() {
  const state = useDemo()
  const reports = state.treasuryReports.filter(report => report.churchId === state.session.churchId)
  const current = reports.find(report => report.periodId === state.session.periodId)
  return <DemoPage title="Treasury Reports" description={`Treasury report status and submission history for ${churchName(state.session.churchId, state)}.`} actions={<Link className={demoButton} to={`/cdsdac/treasury-reports/${current?.id || 'new'}`}>{current ? 'Open current treasury report' : 'Prepare treasury report'}</Link>}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Reports saved`, reports.length], ['Awaiting district review', reports.filter(row => ['Submitted', 'Resubmitted'].includes(row.status)).length], ['Corrections requested', reports.filter(row => row.status === 'Correction requested').length], ['Received', reports.filter(row => row.status === 'Received').length]]} />
    {reports.length ? <DemoTable headings={['Reporting period', 'Status', 'Submissions', 'Action']}>{reports.slice().sort((a, b) => b.periodId.localeCompare(a.periodId)).map(report => <tr key={report.id}><td className="px-5 py-4 font-semibold">{periodLabel(report.periodId, state)}</td><td className="px-5 py-4"><DemoStatus value={report.status} /></td><td className="px-5 py-4">{report.submissionCount}</td><td className="px-5 py-4"><Link className="font-semibold text-indigo-600" to={`/cdsdac/treasury-reports/${report.id}`}>Open report</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No treasury report is available for this congregation." />}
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
  return <DemoPage title="Treasury report" description={`${churchName(state.session.churchId, state)} · ${periodLabel(existing?.periodId || periodId, state)}.`}>
    <Link className="text-sm font-semibold text-indigo-600" to="/cdsdac/treasury-reports">← Treasury Reports</Link>
    {existing && <DemoStatus value={existing.status} />}
    {editable ? <LocalTreasuryReportEditor key={existing?.id || periodId} report={existing} periodId={periodId} /> : <><TreasuryFigureCards figures={existing.figures} /><section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Submitted summary</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{existing.summary}</p>{existing.correctionNote && <p className="mt-3 whitespace-pre-line text-sm text-amber-800">District review note: {existing.correctionNote}</p>}{existing.responseNote && <p className="mt-3 whitespace-pre-line text-sm text-indigo-800">Local treasurer response: {existing.responseNote}</p>}</section></>}
    {existing && <ReportHistory report={existing} />}
  </DemoPage>
}

function DistrictTreasuryOverview() {
  const state = useDemo()
  const reports = state.treasuryReports.filter(report => report.periodId === state.session.periodId && report.status !== 'Draft').map(treasuryReportView)
  const totals = reports.reduce((sum, report) => ({
    receipts: sum.receipts + Number(report.figures.receipts),
    expenses: sum.expenses + Number(report.figures.expenses),
    balance: sum.balance + Number(report.figures.balance),
  }), { receipts: 0, expenses: 0, balance: 0 })
  return <DemoPage title="District Treasury Officer overview" description={`Submitted treasury totals by congregation for ${periodLabel(state.session.periodId, state)}. Individual giving entries remain in the local treasurer view.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Reports submitted`, reports.length], ['Submitted receipts', money(totals.receipts)], ['Submitted expenses', money(totals.expenses)], ['Submitted net balance', money(totals.balance)]]} />
    <div className="flex flex-wrap gap-3"><Link className={demoSecondary} to="/cdsdac/treasury-summaries">Congregation Summaries</Link><Link className={demoSecondary} to="/cdsdac/treasury-inbox">Report Inbox</Link><Link className={demoSecondary} to="/cdsdac/consolidated-reports">Consolidated Reports</Link></div>
    <TreasurySummaryTable state={state} />
  </DemoPage>
}
export { DistrictTreasuryOverview }

function TreasurySummaryTable({ state }) {
  return <DemoTable headings={['Congregation', 'Receipts', 'Expenses', 'Net balance', 'Report status']}>{state.treasurySummaries.map(row => <tr key={row.churchId}><td className="px-5 py-4 font-semibold">{row.churchName}</td>{row.included ? <><td className="px-5 py-4">{money(row.figures.receipts)}</td><td className="px-5 py-4">{money(row.figures.expenses)}</td><td className="px-5 py-4 font-semibold">{money(row.figures.balance)}</td></> : <><td className="px-5 py-4">—</td><td className="px-5 py-4">—</td><td className="px-5 py-4">—</td></>}<td className="px-5 py-4">{row.status === 'Not submitted' ? row.status : <DemoStatus value={row.status} />}</td></tr>)}</DemoTable>
}

export function CongregationSummaries() {
  const state = useDemo()
  const reports = state.treasurySummaries.filter(report => report.included)
  const totals = reports.reduce((sum, report) => ({
    receipts: sum.receipts + Number(report.figures.receipts),
    expenses: sum.expenses + Number(report.figures.expenses),
    balance: sum.balance + Number(report.figures.balance),
  }), { receipts: 0, expenses: 0, balance: 0 })
  return <DemoPage title="Congregation Summaries" description={`Submitted totals by congregation for ${periodLabel(state.session.periodId, state)}. Report figures are saved snapshots; no individual giving is displayed.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Submitted congregations`, `${reports.length} / ${state.treasurySummaries.length}`], ['Submitted receipts', money(totals.receipts)], ['Submitted expenses', money(totals.expenses)], ['Submitted net balance', money(totals.balance)]]} />
    <TreasurySummaryTable state={state} />
  </DemoPage>
}

export function TreasuryReportInbox() {
  const state = useDemo()
  const [status, setStatus] = useState('')
  const reports = state.treasuryReports.filter(report => report.periodId === state.session.periodId && report.status !== 'Draft').map(treasuryReportView)
  const rows = reports.filter(report => !status || report.status === status)
  return <DemoPage title="Treasury Report Inbox" description={`Submitted congregation treasury reports for ${periodLabel(state.session.periodId, state)}. Review notes and report totals are shared with each local treasurer.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Submitted / resubmitted`, reports.filter(row => ['Submitted', 'Resubmitted'].includes(row.status)).length], ['Corrections requested', reports.filter(row => row.status === 'Correction requested').length], ['Received', reports.filter(row => row.status === 'Received').length]]} />
    <select aria-label="Filter treasury report status" className={`${demoControl} max-w-64`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All report statuses</option>{treasuryReportStatuses.filter(item => item !== 'Draft').map(item => <option key={item}>{item}</option>)}</select>
    {rows.length ? <DemoTable headings={['Congregation', 'Period', 'Receipts', 'Expenses', 'Net balance', 'Status', 'Action']}>{rows.map(report => <tr key={report.id}><td className="px-5 py-4 font-semibold">{churchName(report.churchId, state)}</td><td className="px-5 py-4">{periodLabel(report.periodId, state)}</td><td className="px-5 py-4">{money(report.figures.receipts)}</td><td className="px-5 py-4">{money(report.figures.expenses)}</td><td className="px-5 py-4">{money(report.figures.balance)}</td><td className="px-5 py-4"><DemoStatus value={report.status} /></td><td className="px-5 py-4"><Link className="font-semibold text-indigo-600" to={`/cdsdac/treasury-inbox/${report.id}`}>Review report</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No submitted treasury reports match this period and status." />}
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
  const review = async outcome => {
    const saved = await dispatchDemo({ type: 'treasury.report.review', reportId: report.id, outcome, note })
    if (!saved) { setError('Unable to review this report. Check your access and try again.'); return }
    setError('')
    setMessage(outcome === 'correction' ? 'Review note sent to the local treasurer.' : 'Treasury report marked received.')
  }
  return <DemoPage title="Treasury report review" description={`${churchName(report.churchId, state)} · ${periodLabel(report.periodId, state)}. District view contains submitted totals, never individual giving entries.`}>
    <Link className="text-sm font-semibold text-indigo-600" to="/cdsdac/treasury-inbox">← Report Inbox</Link><DemoStatus value={report.status} /><DemoNotice message={message} /><DemoNotice error message={error} />
    <TreasuryFigureCards figures={shown.figures} />
    <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Local treasury summary</h2><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{shown.summary}</p>{report.correctionNote && <p className="mt-3 whitespace-pre-line text-sm text-amber-800"><strong>Review note:</strong> {report.correctionNote}</p>}{shown.responseNote && <p className="mt-3 whitespace-pre-line text-sm text-indigo-800"><strong>Local treasurer response:</strong> {shown.responseNote}</p>}</section>
    {['Submitted', 'Resubmitted'].includes(report.status) && <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"><DemoField label="District review note"><textarea rows={3} className={demoControl} value={note} onChange={event => setNote(event.target.value)} /></DemoField><p className="text-xs text-slate-500">Requesting a correction requires a note. Marking a report received updates its shared status.</p><div className="flex flex-wrap justify-end gap-3"><ActionButton className={demoSecondary} onClick={() => review('correction')}>Request correction</ActionButton><ActionButton className={demoButton} onClick={() => review('received')}>Mark report received</ActionButton></div></section>}
    <ReportHistory report={shown} />
  </DemoPage>
}

export function ConsolidatedReports() {
  const state = useDemo()
  const compiled = state.treasuryConsolidation
  const included = compiled.rows.filter(row => row.included)
  return <DemoPage title="Consolidated Reports" description={`Consolidated treasury preview for ${periodLabel(state.session.periodId, state)}. Figures sum each congregation’s latest submitted snapshot; drafts are excluded.`}>
    <PeriodSummary periodId={state.session.periodId} />
    <DemoStats items={[[`Submitted congregation reports`, `${included.length} / ${compiled.rows.length}`], ['Total receipts', money(compiled.totals.receipts)], ['Total expenses', money(compiled.totals.expenses)], ['Net balance', money(compiled.totals.balance)]]} />
    <p className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">Preview only. Totals are calculated from submitted report snapshots and are consistent with the congregation summary for this period.</p>
    <TreasurySummaryTable state={state} />
    {included.length ? <section aria-label="Consolidated treasury report preview" className="space-y-5 rounded-xl border border-indigo-200 bg-indigo-50 p-5"><div><h2 className="text-xl font-bold text-indigo-900">Consolidated treasury report · {periodLabel(state.session.periodId, state)}</h2><p className="mt-2 text-xs text-indigo-800">Figures use district-submitted report snapshots in Ghana cedis. No report is filed, sent or published.</p></div><TreasuryFigureCards figures={compiled.totals} /><DemoTable headings={['Congregation', 'Receipts', 'Expenses', 'Net balance', 'Status']}>{included.map(row => <tr key={row.churchId}><td className="px-5 py-4 font-semibold">{row.churchName}</td><td className="px-5 py-4">{money(row.figures.receipts)}</td><td className="px-5 py-4">{money(row.figures.expenses)}</td><td className="px-5 py-4">{money(row.figures.balance)}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td></tr>)}</DemoTable></section> : <DemoEmpty text="No submitted reports are available for this period." />}
  </DemoPage>
}
