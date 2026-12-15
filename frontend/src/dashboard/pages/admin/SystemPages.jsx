import SettingsPage from './SettingsPage'
import AuditPage from './AuditPage'
import AssignmentScope from '../../components/AssignmentScope'
import { ActionButton, ActionForm } from '../../components/ActionControls'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, Plus } from 'lucide-react'
import DepartmentCard from '../../components/DepartmentCard'
import { departmentColor, departmentColors } from '../../demo/departmentColors'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoRestricted, DemoStats, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { officerName } from '../../demo/adminModel'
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
    <section className="space-y-4"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Recent activity</h2><Link to="/cdsdac/audit" className="text-sm font-semibold text-indigo-600">Full Audit Log</Link></div>{state.audit.slice(0, 5).map(entry => <article key={entry.id} className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{entry.action}</h3><time className="text-xs text-slate-500">{entry.at && !Number.isNaN(Date.parse(entry.at)) ? new Date(entry.at).toLocaleString('en-GB') : 'Time not recorded'}</time></div><p className="mt-2 text-sm leading-relaxed text-slate-600">{entry.summary}</p><p className="mt-2 text-xs text-slate-500">actor: {entry.actor}</p></article>)}</section>
  </DemoPage>
}

function DepartmentForm({ department, onClose }) {
  const navigate = useNavigate()
  const state = useDemo()
  const { error: workspaceError } = useWorkspace()
  const [value, setValue] = useState(() => ({ name: department?.name ?? '', fullName: department?.fullName ?? department?.name ?? '', notes: department?.notes ?? department?.description ?? '', color: departmentColor(department || {}) }))
  const [error, setError] = useState('')
  return <DemoDialog title={department ? 'Edit department' : 'Add department'} onClose={onClose}>
    <ActionForm className="space-y-5" onSubmit={async event => {
      event.preventDefault()
      setError('')
      if (!value.name.trim() || !value.fullName.trim()) { setError('Enter a department name and full name.'); return }
      const saved = await dispatchDemo({ type: department ? 'department.update' : 'department.create', value: { ...value, id: department?.id, revision: department?.revision } })
      if (saved) { onClose(); navigate(`/cdsdac/departments/${encodeURIComponent(saved.id)}`) }
    }}>
      <p className="text-sm text-slate-500">{department ? 'Update the department details and card color. Existing officer assignments and programmes stay connected.' : 'Create a department for district and local officer assignments. The new department will be active.'}</p>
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
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4"><p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Live card preview</p><div className="mx-auto max-w-sm"><DepartmentCard department={{ ...value, status: department?.status || 'Active' }} metrics={[["Assigned officers", department ? new Set(state.assignments.filter(row => row.departmentId === department.id && row.status === 'Active').map(row => row.officerId)).size : 0], ['Programmes', department ? state.programmes.filter(row => row.departmentId === department.id).length : 0]]} preview /></div></div>
      <div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={onClose}>Cancel</ActionButton><ActionButton type="submit" className={demoButton}>Save department</ActionButton></div>
    </ActionForm>
  </DemoDialog>
}

export function DepartmentDirectory() {
  const state = useDemo()
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const rows = state.departments.filter(row => `${row.name} ${row.fullName}`.toLowerCase().includes(search.toLowerCase()))
  return <DemoPage title="Departments" description="Shared  departments, programmes and district/local officer assignments." actions={state.session.role === 'system-admin' && <ActionButton className={demoButton} onClick={() => setAdding(true)}><Plus size={16} /> Add department</ActionButton>}><input aria-label="Search departments" className={`${demoControl} max-w-md`} placeholder="Search departments…" value={search} onChange={event => setSearch(event.target.value)} />
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{rows.map(department => {
      const assignments = state.assignments.filter(row => row.departmentId === department.id && row.status === 'Active')
      return <DepartmentCard key={department.id} department={department} metrics={[["Assigned officers", new Set(assignments.map(row => row.officerId)).size], ["Programmes (all periods)", state.programmes.filter(row => row.departmentId === department.id).length]]} to={`/cdsdac/departments/${encodeURIComponent(department.id)}`} onEdit={state.session.role === 'system-admin' ? () => setEditing(department) : undefined} />
    })}</div>{!rows.length && <DemoEmpty text="No departments match this search." />}
    {adding && state.session.role === 'system-admin' && <DepartmentForm onClose={() => setAdding(false)} />}
    {editing && state.session.role === 'system-admin' && <DepartmentForm department={editing} onClose={() => setEditing(null)} />}
  </DemoPage>
}
export function DepartmentDetail() {
  const state = useDemo()
  const [editing, setEditing] = useState(false)
  const { id } = useParams()
  if (isDepartmentRole(state.session.role) && id !== state.session.departmentId) return <DemoRestricted />
  const department = state.departments.find(row => row.id === id)
  if (!department) return <DemoPage title="Department not found" description="This department is unavailable."><Link to="/cdsdac/departments" className={demoSecondary}>Back to departments</Link></DemoPage>
  const assignments = state.assignments.filter(row => row.departmentId === id && row.status === 'Active' && inDemoScope(state.session, row))
  return <DemoPage title="Department details" description={`${department.name} · ${department.fullName} ·  directory`} actions={state.session.role === 'system-admin' && <ActionButton className={demoButton} onClick={() => setEditing(true)}>Edit department</ActionButton>}>
    <Link to="/cdsdac/departments" className="text-sm font-semibold text-indigo-600">← Departments</Link><section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-2xl font-bold">{department.fullName}</h2><p className="mt-3 text-sm leading-relaxed text-slate-500">{department.description || department.notes}</p></section>
    <h2 className="text-lg font-bold">District and local assignments</h2>{assignments.length ? <DemoTable headings={['officer', 'Role', 'Scope', 'Details']}>{assignments.map(row => { const officer = state.officers.find(item => item.id === row.officerId); return <tr key={row.id}><td className="px-5 py-4 font-semibold">{officerName(state, officer)}</td><td className="px-5 py-4">{roleFor(row.role).name}</td><td className="max-w-xs whitespace-normal px-5 py-4"><AssignmentScope assignment={row} state={state} /></td><td className="px-5 py-4">{state.session.role === 'system-admin' ? <Link to={`/cdsdac/officers/${encodeURIComponent(row.officerId)}`} className="font-semibold text-indigo-600">View officer</Link> : 'assignment'}</td></tr> })}</DemoTable> : <DemoEmpty text="No active assignments for this department." />}
    {editing && state.session.role === 'system-admin' && <DepartmentForm department={department} onClose={() => setEditing(false)} />}
  </DemoPage>
}

export function AuditLog() { return <AuditPage /> }
export function AdminSettings() { return <SettingsPage /> }
