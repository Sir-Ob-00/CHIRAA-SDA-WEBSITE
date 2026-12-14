import { ActionButton, ActionForm } from '../../components/ActionControls'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import DepartmentCard from '../../components/DepartmentCard'
import { departmentColors } from '../../demo/departmentColors'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoRestricted, DemoStats, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { assignmentScope, officerName } from '../../demo/adminModel'
import { isDepartmentRole, roleFor } from '../../demo/roleConfig'
import { inDemoScope } from '../../demo/demoData'
import { useWorkspace } from '../../workspace/WorkspaceContext'

export function SystemOverview() {
  const state = useDemo()
  const links = [['Congregations', 'churches'], ['Departments', 'departments'], ['User Accounts', 'users'], ['Officer directory', 'officers'], ['Role Assignments', 'assignments'], ['Audit Log', 'audit'], ['Settings', 'settings'], ['Website content', 'wcm/home']]
  const dualOfficer = state.officers.find(row => state.assignments.filter(assignment => assignment.officerId === row.id && assignment.status === 'Active').length > 1)
  return <DemoPage title="System Administrator overview">
    <DemoStats items={[["congregations", state.congregations.length, '/cdsdac/churches'], ['Departments', state.departments.length, '/cdsdac/departments'], ['user accounts', state.officers.length, '/cdsdac/users'], ['Active role assignments', state.assignments.filter(row => row.status === 'Active').length, '/cdsdac/assignments']]} />
    <div className="grid gap-5 lg:grid-cols-2"><section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">System administration</h2><div className="grid gap-3 sm:grid-cols-2">{links.map(([label, path]) => <Link key={path} to={`/cdsdac/${path}`} className={demoSecondary}>{label}</Link>)}</div></section>
      <section className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50 p-6"><h2 className="text-lg font-bold text-indigo-900">One officer, multiple scoped roles</h2><p className="text-sm leading-relaxed text-indigo-900">The seeded example for {dualOfficer ? officerName(state, dualOfficer) : 'Ama Mensah'} combines Local Church Clerk at Central Church with District AY Leader. Explore the officer’s current assignments to assign another role or revoke one independently.</p><Link to="/cdsdac/officers" className={demoButton}>View officers</Link><p className="text-xs text-indigo-700">Changes apply to the district workspace.</p></section></div>
    <section className="space-y-4"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Recent activity</h2><Link to="/cdsdac/audit" className="text-sm font-semibold text-indigo-600">Full Audit Log</Link></div>{state.audit.slice(0, 5).map(entry => <article key={entry.id} className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{entry.action}</h3><time className="text-xs text-slate-500">{new Date(entry.at).toLocaleString('en-GB')}</time></div><p className="mt-2 text-sm leading-relaxed text-slate-600">{entry.summary}</p><p className="mt-2 text-xs text-slate-500">actor: {entry.actor}</p></article>)}</section>
  </DemoPage>
}

function AddDepartmentForm({ onClose }) {
  const navigate = useNavigate()
  const { error: workspaceError } = useWorkspace()
  const [value, setValue] = useState({ name: '', fullName: '', notes: '', color: '#2563eb' })
  const [error, setError] = useState('')
  return <DemoDialog title="Add department" onClose={onClose}>
    <ActionForm className="space-y-5" onSubmit={async event => {
      event.preventDefault()
      setError('')
      if (!value.name.trim() || !value.fullName.trim()) { setError('Enter a department name and full name.'); return }
      const saved = await dispatchDemo({ type: 'department.create', value })
      if (saved) navigate(`/cdsdac/departments/${encodeURIComponent(saved.id)}`)
    }}>
      <p className="text-sm text-slate-500">Create a department for district and local officer assignments. The new department will be active.</p>
      <DemoNotice error message={error || workspaceError} />
      <DemoField label="Department name"><input required maxLength={120} className={demoControl} placeholder="e.g. Health" value={value.name} onChange={event => setValue({ ...value, name: event.target.value })} /></DemoField>
      <DemoField label="Full name"><input required maxLength={200} className={demoControl} placeholder="e.g. Health Ministries" value={value.fullName} onChange={event => setValue({ ...value, fullName: event.target.value })} /></DemoField>
      <DemoField label="Description (optional)"><textarea rows={3} maxLength={2000} className={demoControl} value={value.notes} onChange={event => setValue({ ...value, notes: event.target.value })} /></DemoField>
      <fieldset><legend className="text-sm font-semibold text-slate-700">Card color</legend><p className="mt-1 text-xs text-slate-500">Choose a color for this department throughout the dashboard.</p>
        <div className="mt-3 flex flex-wrap gap-3">{departmentColors.map(color => <label key={color.value} className="relative cursor-pointer">
          <input type="radio" name="department-color" value={color.value} checked={value.color === color.value} onChange={() => setValue({ ...value, color: color.value })} className="peer sr-only" aria-label={color.name} />
          <span style={{ backgroundColor: color.value }} className="flex h-10 w-10 items-center justify-center rounded-full border-4 border-white text-white shadow-sm ring-1 ring-slate-200 peer-checked:ring-2 peer-checked:ring-indigo-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-indigo-600">{value.color === color.value && <Check size={17} aria-hidden="true" />}</span>
        </label>)}</div>
        <p className="mt-3 text-xs font-medium text-slate-600">Selected: {departmentColors.find(color => color.value === value.color)?.name}</p>
      </fieldset>
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4"><p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Live card preview</p><div className="mx-auto max-w-sm"><DepartmentCard department={value} metrics={[["Assigned officers", 0], ['Programmes', 0]]} preview /></div></div>
      <div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={onClose}>Cancel</ActionButton><ActionButton type="submit" className={demoButton}>Save department</ActionButton></div>
    </ActionForm>
  </DemoDialog>
}

export function DepartmentDirectory() {
  const state = useDemo()
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const rows = state.departments.filter(row => `${row.name} ${row.fullName}`.toLowerCase().includes(search.toLowerCase()))
  return <DemoPage title="Departments" description="Shared  departments, programmes and district/local officer assignments." actions={state.session.role === 'system-admin' && <ActionButton className={demoButton} onClick={() => setAdding(true)}><Plus size={16} /> Add department</ActionButton>}><input aria-label="Search departments" className={`${demoControl} max-w-md`} placeholder="Search departments…" value={search} onChange={event => setSearch(event.target.value)} />
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{rows.map(department => {
      const assignments = state.assignments.filter(row => row.departmentId === department.id && row.status === 'Active')
      return <DepartmentCard key={department.id} department={department} metrics={[["Assigned officers", new Set(assignments.map(row => row.officerId)).size], ["Programmes (all periods)", state.programmes.filter(row => row.departmentId === department.id).length]]} to={`/cdsdac/departments/${encodeURIComponent(department.id)}`} />
    })}</div>{!rows.length && <DemoEmpty text="No departments match this search." />}
    {adding && state.session.role === 'system-admin' && <AddDepartmentForm onClose={() => setAdding(false)} />}
  </DemoPage>
}
export function DepartmentDetail() {
  const state = useDemo()
  const { id } = useParams()
  if (isDepartmentRole(state.session.role) && id !== state.session.departmentId) return <DemoRestricted />
  const department = state.departments.find(row => row.id === id)
  if (!department) return <DemoPage title="Department not found" description="This department is unavailable."><Link to="/cdsdac/departments" className={demoSecondary}>Back to departments</Link></DemoPage>
  const assignments = state.assignments.filter(row => row.departmentId === id && row.status === 'Active' && inDemoScope(state.session, row))
  return <DemoPage title="Department details" description={`${department.name} · ${department.fullName} ·  directory`}>
    <Link to="/cdsdac/departments" className="text-sm font-semibold text-indigo-600">← Departments</Link><section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-2xl font-bold">{department.fullName}</h2><p className="mt-3 text-sm leading-relaxed text-slate-500">{department.description || department.notes}</p></section>
    <h2 className="text-lg font-bold">District and local assignments</h2>{assignments.length ? <DemoTable headings={['officer', 'Role', 'Scope', 'Details']}>{assignments.map(row => { const officer = state.officers.find(item => item.id === row.officerId); return <tr key={row.id}><td className="px-5 py-4 font-semibold">{officerName(state, officer)}</td><td className="px-5 py-4">{roleFor(row.role).name}</td><td className="max-w-xs whitespace-normal px-5 py-4">{assignmentScope(row, state)}</td><td className="px-5 py-4">{state.session.role === 'system-admin' ? <Link to={`/cdsdac/officers/${encodeURIComponent(row.officerId)}`} className="font-semibold text-indigo-600">View officer</Link> : 'assignment'}</td></tr> })}</DemoTable> : <DemoEmpty text="No active assignments for this department." />}
  </DemoPage>
}

export function AuditLog() {
  const state = useDemo()
  const [params] = useSearchParams()
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const entity = params.get('entity')
  const rows = state.audit.filter(row => (!entity || row.entityId === entity) && (!action || row.action === action) && `${row.summary} ${row.actor} ${row.action}`.toLowerCase().includes(search.toLowerCase()))
  return <DemoPage title="Audit Log" description="entries record successful congregation, account, role and settings changes in this browser. This is not a production audit service.">
    {entity && <Link to="/cdsdac/audit" className="text-sm font-semibold text-indigo-600">Show audit entries for all entities</Link>}
    <div className="flex flex-wrap gap-3"><input aria-label="Search audit entries" className={`${demoControl} max-w-md`} placeholder="Search activity or actor…" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filter audit action" className={`${demoControl} max-w-64`} value={action} onChange={event => setAction(event.target.value)}><option value="">All actions</option>{[...new Set(state.audit.map(row => row.action))].map(label => <option key={label}>{label}</option>)}</select></div>
    <p className="text-xs text-slate-500">{rows.length} entries · newest first · all reporting periods</p>
    {rows.map(entry => <article key={entry.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">{entry.action}</h2><p className="mt-1 text-xs text-slate-500">{entry.entityType} · actor: {entry.actor}</p></div><time className="text-xs text-slate-500">{new Date(entry.at).toLocaleString('en-GB')}</time></div><p className="text-sm leading-relaxed text-slate-600">{entry.summary}</p>
      {entry.changes.length > 0 && <details className="rounded-lg bg-slate-50 p-3"><summary className="cursor-pointer text-sm font-semibold">View recorded changes</summary><dl className="mt-4 space-y-3">{entry.changes.map(change => <div key={change.field} className="grid gap-2 text-xs sm:grid-cols-3"><dt className="break-words font-semibold">{change.field}</dt><dd className="whitespace-pre-line break-words text-slate-500">Before: {change.before}</dd><dd className="whitespace-pre-line break-words text-slate-800">After: {change.after}</dd></div>)}</dl></details>}
      {entry.entityType === 'Officer' && <Link to={`/cdsdac/officers/${encodeURIComponent(entry.entityId)}`} className="inline-block text-sm font-semibold text-indigo-600">View officer</Link>}{entry.entityType === 'Congregation' && <Link to={`/cdsdac/churches/${entry.entityId}`} className="inline-block text-sm font-semibold text-indigo-600">View congregation</Link>}
    </article>)}{!rows.length && <DemoEmpty text="No audit entries match these filters." />}
  </DemoPage>
}
export function AdminSettings() {
  const state = useDemo()
  const [value, setValue] = useState(() => ({ ...state.settings }))
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  return <DemoPage title="Settings" description="Manage the district label, support address and reporting reminders." actions={<Link to="/cdsdac/periods" className={demoSecondary}>Reporting periods</Link>}><ActionForm className="max-w-2xl space-y-5 rounded-xl border border-slate-200 bg-white p-6" onSubmit={async event => { event.preventDefault(); try { if (!await dispatchDemo({ type: 'settings.save', value })) { setError(true); setMessage('Settings could not be saved.'); return } setError(false); setMessage('Settings saved.') } catch (cause) { setError(true); setMessage(cause.message) } }}><h2 className="text-lg font-bold">workspace preferences</h2><DemoNotice message={message} error={error} /><DemoField label="District label in demo assignments"><input required className={demoControl} value={value.districtLabel} onChange={event => setValue({ ...value, districtLabel: event.target.value })} /></DemoField><DemoField label="support email (example.com)"><input required type="email" className={demoControl} value={value.supportEmail} onChange={event => setValue({ ...value, supportEmail: event.target.value })} /></DemoField><label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={value.showReminders} onChange={event => setValue({ ...value, showReminders: event.target.checked })} className="h-4 w-4 accent-indigo-600" /> Show reporting-period reminders</label><p className="text-xs text-slate-500">The support address appears on demo profiles. Reporting-period reminders appear on the shared Notifications screen; no messages are sent.</p><ActionButton className={demoButton}>Save demo settings</ActionButton></ActionForm></DemoPage>
}
