import { ActionButton, ActionForm } from '../../components/ActionControls'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { officerName } from '../../demo/adminModel'

function CongregationForm({ congregation, onClose }) {
  const [value, setValue] = useState(() => congregation ? { ...congregation, meetingTimes: Array.isArray(congregation.meetingTimes) ? congregation.meetingTimes.join('\n') : congregation.meetingTimes || '' } : { name: '', code: '', location: '', address: '', email: '', meetingTimes: '', status: 'Active', notes: '' })
  const [error, setError] = useState('')
  const fields = [['name', 'congregation name', true], ['code', 'Directory code', true], ['location', 'community / location', true], ['address', 'address'], ['email', 'contact email (example.com)'], ['meetingTimes', 'Meeting times']]
  return <DemoDialog title={congregation ? 'Edit congregation' : 'Add congregation'} onClose={onClose}><ActionForm className="space-y-5" onSubmit={async event => {
    event.preventDefault()
    try { const saved = await dispatchDemo({ type: 'congregation.save', value }); if (!saved) { setError('Unable to save. Please check the error and retry.'); return } onClose(saved.id) } catch (cause) { setError(cause.message) }
  }}><p className="text-sm text-slate-500">Changes are saved to the district directory.</p><DemoNotice error message={error} />
    {fields.map(([key, label, required]) => <DemoField key={key} label={label}><input required={required} type={key === 'email' ? 'email' : 'text'} className={demoControl} value={value[key] ?? ''} onChange={event => setValue({ ...value, [key]: event.target.value })} /></DemoField>)}
    <DemoField label="Directory status"><select className={demoControl} value={value.status} onChange={event => setValue({ ...value, status: event.target.value })}><option>Active</option><option>Inactive</option></select></DemoField>
    <DemoField label="notes"><textarea rows={3} className={demoControl} value={value.notes ?? ''} onChange={event => setValue({ ...value, notes: event.target.value })} /></DemoField>
    <div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</ActionButton><ActionButton className={`${demoButton} cursor-pointer`}>Save congregation</ActionButton></div>
  </ActionForm></DemoDialog>
}

export function CongregationDirectory() {
  const state = useDemo()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const rows = state.congregations.filter(row => `${row.name} ${row.code} ${row.location}`.toLowerCase().includes(search.toLowerCase()) && (!status || row.status === status))
  return <DemoPage title="Congregations" description="Manage the shared  congregation directory. Adding or editing a record creates a Audit Log entry." actions={<ActionButton className={demoButton} onClick={() => setAdding(true)}><Plus size={16} /> Add congregation</ActionButton>}>
    <DemoStats items={[["congregations", state.congregations.length], ['Active', state.congregations.filter(row => row.status === 'Active').length], ['Inactive', state.congregations.filter(row => row.status === 'Inactive').length]]} />
    <div className="flex flex-wrap gap-3"><input aria-label="Search congregations" placeholder="Search name, code or location…" className={`${demoControl} max-w-md`} value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filter congregation status" className={`${demoControl} max-w-44`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option><option>Active</option><option>Inactive</option></select></div>
    {rows.length ? <DemoTable headings={['Congregation', 'Location', 'status', 'Details']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4"><p className="font-semibold">{row.name}</p><p className="mt-1 text-xs text-slate-500">{row.code}</p></td><td className="px-5 py-4">{row.location}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4"><Link to={`/cdsdac/churches/${row.id}`} className="font-semibold text-indigo-600">View congregation</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No congregations match these filters." />}
    {adding && <CongregationForm onClose={id => { setAdding(false); if (id) navigate(`/cdsdac/churches/${id}`) }} />}
  </DemoPage>
}

export function CongregationDetail() {
  const { id } = useParams()
  const state = useDemo()
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState('')
  const congregation = state.congregations.find(row => row.id === id)
  if (!congregation) return <DemoPage title="Congregation not found" description="This directory record is unavailable."><Link className={demoSecondary} to="/cdsdac/churches">Back to congregations</Link></DemoPage>
  const officers = state.officers.filter(officer => state.assignments.some(assignment => assignment.officerId === officer.id && assignment.churchId === id && assignment.status === 'Active'))
  return <DemoPage title="Congregation details" description={`${congregation.name} · ${congregation.code} ·  record`} actions={state.session.role === 'system-admin' && <ActionButton className={demoButton} onClick={() => setEditing(true)}>Edit congregation</ActionButton>}>
    <Link to="/cdsdac/churches" className="text-sm font-semibold text-indigo-600">← Congregations</Link><DemoNotice message={saved} />
    <DemoStats items={[["members", state.members.filter(row => row.churchId === id).length], ['Programmes (all periods)', state.programmes.filter(row => row.churchId === id).length], ['Active role assignments', state.assignments.filter(row => row.churchId === id && row.status === 'Active').length]]} />
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{congregation.name}</h2><DemoStatus value={congregation.status} /></div><dl className="grid gap-5 text-sm sm:grid-cols-2">{[['Location', congregation.location], ['address', congregation.address], ['email', congregation.email], ['Meeting times', congregation.meetingTimes], ['Notes', congregation.notes]].map(([label, value]) => <div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-line break-words font-medium">{value || 'Not provided'}</dd></div>)}</dl></section>
    <section className="space-y-4"><h2 className="text-lg font-bold">Officers with local assignments</h2>{officers.length ? <div className="grid gap-4 sm:grid-cols-2">{officers.map(officer => <div key={officer.id} className="rounded-xl border border-slate-200 bg-white p-5"><p className="font-semibold">{officerName(state, officer)}</p><p className="mt-1 text-xs text-slate-500">officer · {officer.status}</p>{state.session.role === 'system-admin' && <Link to={`/cdsdac/officers/${encodeURIComponent(officer.id)}`} className="mt-3 inline-block text-sm font-semibold text-indigo-600">View officer</Link>}</div>)}</div> : <DemoEmpty text="No officers have a local assignment for this congregation." />}</section>
    {editing && <CongregationForm congregation={congregation} onClose={id => { setEditing(false); if (id) setSaved('Congregation saved.') }} />}
  </DemoPage>
}
