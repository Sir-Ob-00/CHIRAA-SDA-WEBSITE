import { ActionButton, ActionForm } from '../components/ActionControls'
import ReportHistory from '../components/ReportHistory'
import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { churchName, departmentName, scopedDemo } from '../demo/demoData'
import { isDistrictScope, roleFor } from '../demo/roleConfig'
import { dispatchDemo, useDemo } from '../demo/demoStore'
import { DemoDialog, DemoEmpty, DemoField, DemoFilters, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary, filterDemo, initialFilters } from '../demo/demoUiUtils'

function ReportForm({ report, onClose, district = false }) {
  const state = useDemo()
  const programmes = scopedDemo(state).programmes.filter(programme => (programme.churchId === 'district') === district).filter(programme => programme.id === report?.programmeId || !state.reports.some(row => row.programmeId === programme.id))
  const [value, setValue] = useState(() => report || { programmeId: programmes[0]?.id || '', month: state.session.periodId, attendance: 0, summary: '', outcomes: '', challenges: '', nextSteps: '' })
  const [error, setError] = useState('')
  const submit = async event => {
    event.preventDefault()
    const submitting = event.nativeEvent.submitter?.value === 'submit'
    const saved = await dispatchDemo({ type: 'report', value, submit: submitting })
    if (!saved) { setError('Unable to save the programme report.'); return }
    onClose(submitting ? 'Report submitted for district review.' : 'Report draft saved.')
  }
  return <DemoDialog title={report ? 'Edit report' : 'Create report'} onClose={onClose}><ActionForm className="space-y-5" onSubmit={submit}>
    <DemoNotice message={error} error />
    {report?.reviewNote && <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900"><p className="font-semibold">District feedback</p><p className="mt-1 whitespace-pre-line">{report.reviewNote}</p></div>}
    <DemoField label="Programme"><select required disabled={!!report} className={demoControl} value={value.programmeId} onChange={event => setValue({ ...value, programmeId: event.target.value })}><option value="">Select programme</option>{programmes.map(programme => <option key={programme.id} value={programme.id}>{programme.title} · {churchName(programme.churchId, state)} · {departmentName(programme.departmentId, state)}</option>)}</select></DemoField>
    <p className="text-xs text-slate-500">One report per programme. You can draft ahead; mark the programme Completed before submitting.</p>
    <div className="grid gap-4 sm:grid-cols-2"><DemoField label="Reporting month"><input required type="month" className={demoControl} value={value.month} onChange={event => setValue({ ...value, month: event.target.value })} /></DemoField><DemoField label="Actual attendance"><input required type="number" min="0" step="1" className={demoControl} value={value.attendance} onChange={event => setValue({ ...value, attendance: event.target.value })} /></DemoField></div>
    {[['summary', 'Summary'], ['outcomes', 'Outcomes'], ['challenges', 'Challenges (optional)'], ['nextSteps', 'Next steps']].map(([key, label]) => <DemoField key={key} label={label}><textarea required={key !== 'challenges'} rows={3} className={demoControl} value={value[key]} onChange={event => setValue({ ...value, [key]: event.target.value })} /></DemoField>)}
    <div className="flex flex-wrap justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</ActionButton><ActionButton value="draft" formNoValidate className={demoSecondary}>Save draft</ActionButton><ActionButton value="submit" className={demoButton}>Submit report</ActionButton></div>
  </ActionForm></DemoDialog>
}
export function ReportDetail({ report, onClose, onEdit }) {
  const state = useDemo()
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const canReview = roleFor(state.session.role).review && report.status === 'Submitted' && (report.churchId !== 'district' || ['system-admin', 'district-pastor'].includes(state.session.role))
  const canEdit = (roleFor(state.session.role).submit || (state.session.role === 'district-department-leader' && report.churchId === 'district')) && ['Draft', 'Returned'].includes(report.status)
  const review = async status => {
    const saved = await dispatchDemo({ type: 'review', reportId: report.id, status, note })
    if (!saved) { setError('Unable to review this report.'); return }
    onClose(status === 'Approved' ? 'Report approved.' : 'Report returned with your feedback.')
  }
  return <DemoDialog title={canReview ? 'Review report' : 'Report details'} onClose={onClose}><div className="space-y-5">
    <div><DemoStatus value={report.status} /><h3 className="mt-3 text-xl font-bold">{state.programmes.find(programme => programme.id === report.programmeId)?.title}</h3><p className="mt-1 text-sm text-slate-500">{churchName(report.churchId, state)} · {departmentName(report.departmentId, state)}</p><p className="mt-2 text-sm">Period: {report.month} · Attendance: {report.attendance}</p></div>
    {[['summary', 'Summary'], ['outcomes', 'Outcomes'], ['challenges', 'Challenges'], ['nextSteps', 'Next steps']].map(([key, label]) => <section key={key}><h4 className="text-sm font-semibold text-slate-900">{label}</h4><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">{report[key] || 'Not provided'}</p></section>)}
    {report.reviewNote && <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900"><strong>Review feedback</strong><p className="mt-1 whitespace-pre-line">{report.reviewNote}</p></div>}
    <ReportHistory report={report} />
    {canReview && <><DemoField label="Review note (required when returning)"><textarea rows={3} className={demoControl} value={note} onChange={event => setNote(event.target.value)} /></DemoField><DemoNotice message={error} error /><div className="flex flex-wrap justify-end gap-3"><ActionButton className={demoSecondary} onClick={() => review('Returned')}>Request changes</ActionButton><ActionButton className={demoButton} onClick={() => review('Approved')}>Approve report</ActionButton></div></>}
    {canEdit && <ActionButton className={demoButton} onClick={onEdit}>Edit report</ActionButton>}
  </div></DemoDialog>
}
export default function Reports() {
  const state = useDemo()
  const district = useLocation().pathname.endsWith('/department-district-reports')
  const districtLeader = state.session.role === 'district-department-leader'
  const scoped = scopedDemo(state)
  if (districtLeader) scoped.reports = scoped.reports.filter(row => district ? row.churchId === 'district' : row.churchId !== 'district' && row.status !== 'Draft')
  const [params] = useSearchParams()
  const [filters, setFilters] = useState({ ...initialFilters, church: isDistrictScope(state.session.role) ? params.get('church') || '' : '' })
  const [viewing, setViewing] = useState(params.get('report') || '')
  const [editing, setEditing] = useState(null)
  const [status, setStatus] = useState('')
  const report = scoped.reports.find(row => row.id === viewing)
  const rows = filterDemo(scoped.reports, filters, row => (state.programmes.find(programme => programme.id === row.programmeId)?.title || '') + ' ' + row.summary)
  const close = message => { setViewing(''); setEditing(null); if (typeof message === 'string') setStatus(message) }
  return <DemoPage title={district ? 'District Department Reports' : districtLeader ? 'Local Department Reports' : 'Programme reports'} description={district ? 'Prepare district programme reports and follow their review status.' : roleFor(state.session.role).review ? 'Review congregation submissions and return feedback or approve them.' : 'Save a draft, submit for district review and respond to requested changes.'} actions={(roleFor(state.session.role).submit || district) && <ActionButton className={demoButton} onClick={() => setEditing('new')}><Plus size={16} /> Create report</ActionButton>}>
    <DemoNotice message={status} /><DemoStats items={['Draft', 'Submitted', 'Returned', 'Approved'].map(label => [label, scoped.reports.filter(row => row.status === label).length])} /><DemoFilters filters={filters} setFilters={setFilters} statusOptions={['Draft', 'Submitted', 'Returned', 'Approved']} />
    {rows.length ? <DemoTable headings={['Programme', 'Church / department', 'Period', 'Attendance', 'Status', 'Action']}>{rows.map(row => <tr key={row.id}><td className="max-w-xs whitespace-normal px-5 py-4 font-semibold">{state.programmes.find(programme => programme.id === row.programmeId)?.title}</td><td className="px-5 py-4"><p>{churchName(row.churchId, state)}</p><p className="mt-1 text-xs text-slate-500">{departmentName(row.departmentId, state)}</p></td><td className="px-5 py-4">{row.month}</td><td className="px-5 py-4">{row.attendance}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4"><ActionButton className="font-semibold text-indigo-600" onClick={() => setViewing(row.id)}>{roleFor(state.session.role).review && row.status === 'Submitted' ? 'Review' : 'View'}</ActionButton></td></tr>)}</DemoTable> : <DemoEmpty text="No matching reports. Plan a programme, then create a report or clear the filters." />}
    {report && <ReportDetail report={report} onClose={close} onEdit={() => { setViewing(''); setEditing(report) }} />}
    {editing && <ReportForm district={district} report={editing === 'new' ? null : editing} onClose={close} />}
  </DemoPage>
}
