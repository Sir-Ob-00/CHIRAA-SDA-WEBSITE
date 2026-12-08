import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { DemoEmpty, DemoField, DemoNotice, DemoPage, DemoRestricted, DemoStats, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { assignmentScope, DUAL_ROLE_OFFICER_ID, officerName } from '../../demo/adminModel'
import { isDepartmentRole, roleFor } from '../../demo/roleConfig'
import { inDemoScope } from '../../demo/demoData'

export function SystemOverview() {
  const state = useDemo()
  const links = [['Congregations', 'churches'], ['Departments', 'departments'], ['User Accounts', 'users'], ['Officer directory', 'officers'], ['Role Assignments', 'assignments'], ['Audit Log', 'audit'], ['Settings', 'settings'], ['Website content', 'wcm/home']]
  const dualOfficer = state.officers.find(row => row.id === DUAL_ROLE_OFFICER_ID)
  return <DemoPage title="System Administrator overview" description="Directory totals and recent sample administration activity across all reporting periods.">
    <DemoStats items={[["Sample congregations", state.congregations.length], ['Departments', state.departments.length], ['Sample user accounts', state.officers.length], ['Active role assignments', state.assignments.filter(row => row.status === 'Active').length]]} />
    <div className="grid gap-5 lg:grid-cols-2"><section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">System administration</h2><div className="grid gap-3 sm:grid-cols-2">{links.map(([label, path]) => <Link key={path} to={`/cdsdac/${path}`} className={demoSecondary}>{label}</Link>)}</div></section>
      <section className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50 p-6"><h2 className="text-lg font-bold text-indigo-900">One officer, multiple scoped roles</h2><p className="text-sm leading-relaxed text-indigo-900">The seeded example for {dualOfficer ? officerName(state, dualOfficer) : 'Sample Ama Mensah'} combines Local Church Clerk at Cedar Grove SDA with District AY Leader. Explore the officer’s current assignments to assign another role or revoke one independently.</p><Link to={`/cdsdac/officers/${encodeURIComponent(DUAL_ROLE_OFFICER_ID)}`} className={demoButton}>Explore sample officer</Link><p className="text-xs text-indigo-700">Sample interactions only. No production accounts, credentials or permissions change.</p></section></div>
    <section className="space-y-4"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Recent sample activity</h2><Link to="/cdsdac/audit" className="text-sm font-semibold text-indigo-600">Full Audit Log</Link></div>{state.audit.slice(0, 5).map(entry => <article key={entry.id} className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{entry.action}</h3><time className="text-xs text-slate-500">{new Date(entry.at).toLocaleString('en-GB')}</time></div><p className="mt-2 text-sm leading-relaxed text-slate-600">{entry.summary}</p><p className="mt-2 text-xs text-slate-500">Sample actor: {entry.actor}</p></article>)}</section>
  </DemoPage>
}

export function DepartmentDirectory() {
  const state = useDemo()
  const [search, setSearch] = useState('')
  const rows = state.departments.filter(row => `${row.name} ${row.fullName}`.toLowerCase().includes(search.toLowerCase()))
  return <DemoPage title="Departments" description="Shared fictional departments, programmes and district/local officer assignments."><input aria-label="Search departments" className={`${demoControl} max-w-md`} placeholder="Search departments…" value={search} onChange={event => setSearch(event.target.value)} />
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{rows.map(department => {
      const assignments = state.assignments.filter(row => row.departmentId === department.id && row.status === 'Active')
      return <article key={department.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><div><h2 className="text-xl font-bold">{department.name}</h2><p className="mt-1 text-sm text-slate-500">{department.fullName}</p></div><p className="text-sm leading-relaxed text-slate-600">{department.description}</p><div className="grid grid-cols-2 gap-3 text-sm"><div><p className="text-slate-500">Assigned officers</p><p className="mt-1 text-xl font-semibold">{new Set(assignments.map(row => row.officerId)).size}</p></div><div><p className="text-slate-500">Programmes (all periods)</p><p className="mt-1 text-xl font-semibold">{state.programmes.filter(row => row.departmentId === department.id).length}</p></div></div><Link className={demoSecondary} to={`/cdsdac/departments/${department.id}`}>View department</Link></article>
    })}</div>{!rows.length && <DemoEmpty text="No sample departments match this search." />}
  </DemoPage>
}
export function DepartmentDetail() {
  const state = useDemo()
  const { id } = useParams()
  if (isDepartmentRole(state.session.role) && id !== state.session.departmentId) return <DemoRestricted />
  const department = state.departments.find(row => row.id === id)
  if (!department) return <DemoPage title="Department not found" description="This sample department is unavailable."><Link to="/cdsdac/departments" className={demoSecondary}>Back to departments</Link></DemoPage>
  const assignments = state.assignments.filter(row => row.departmentId === id && row.status === 'Active' && inDemoScope(state.session, row))
  return <DemoPage title="Department details" description={`${department.name} · ${department.fullName} · fictional directory`}>
    <Link to="/cdsdac/departments" className="text-sm font-semibold text-indigo-600">← Departments</Link><section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-2xl font-bold">{department.fullName}</h2><p className="mt-3 text-sm leading-relaxed text-slate-500">{department.description}</p></section>
    <h2 className="text-lg font-bold">District and local assignments</h2>{assignments.length ? <DemoTable headings={['Sample officer', 'Role', 'Scope', 'Details']}>{assignments.map(row => { const officer = state.officers.find(item => item.id === row.officerId); return <tr key={row.id}><td className="px-5 py-4 font-semibold">{officerName(state, officer)}</td><td className="px-5 py-4">{roleFor(row.role).name}</td><td className="max-w-xs whitespace-normal px-5 py-4">{assignmentScope(row, state)}</td><td className="px-5 py-4">{state.session.role === 'system-admin' ? <Link to={`/cdsdac/officers/${encodeURIComponent(row.officerId)}`} className="font-semibold text-indigo-600">View officer</Link> : 'Fictional assignment'}</td></tr> })}</DemoTable> : <DemoEmpty text="No active sample assignments for this department." />}
  </DemoPage>
}

export function AuditLog() {
  const state = useDemo()
  const [params] = useSearchParams()
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const entity = params.get('entity')
  const rows = state.audit.filter(row => (!entity || row.entityId === entity) && (!action || row.action === action) && `${row.summary} ${row.actor} ${row.action}`.toLowerCase().includes(search.toLowerCase()))
  return <DemoPage title="Audit Log" description="Sample entries record successful congregation, account, role and settings changes in this browser. This is not a production audit service.">
    {entity && <Link to="/cdsdac/audit" className="text-sm font-semibold text-indigo-600">Show audit entries for all entities</Link>}
    <div className="flex flex-wrap gap-3"><input aria-label="Search audit entries" className={`${demoControl} max-w-md`} placeholder="Search sample activity or actor…" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filter audit action" className={`${demoControl} max-w-64`} value={action} onChange={event => setAction(event.target.value)}><option value="">All actions</option>{[...new Set(state.audit.map(row => row.action))].map(label => <option key={label}>{label}</option>)}</select></div>
    <p className="text-xs text-slate-500">{rows.length} sample entries · newest first · all reporting periods</p>
    {rows.map(entry => <article key={entry.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">{entry.action}</h2><p className="mt-1 text-xs text-slate-500">{entry.entityType} · Sample actor: {entry.actor}</p></div><time className="text-xs text-slate-500">{new Date(entry.at).toLocaleString('en-GB')}</time></div><p className="text-sm leading-relaxed text-slate-600">{entry.summary}</p>
      {entry.changes.length > 0 && <details className="rounded-lg bg-slate-50 p-3"><summary className="cursor-pointer text-sm font-semibold">View recorded changes</summary><dl className="mt-4 space-y-3">{entry.changes.map(change => <div key={change.field} className="grid gap-2 text-xs sm:grid-cols-3"><dt className="break-words font-semibold">{change.field}</dt><dd className="whitespace-pre-line break-words text-slate-500">Before: {change.before}</dd><dd className="whitespace-pre-line break-words text-slate-800">After: {change.after}</dd></div>)}</dl></details>}
      {entry.entityType === 'Officer' && <Link to={`/cdsdac/officers/${encodeURIComponent(entry.entityId)}`} className="inline-block text-sm font-semibold text-indigo-600">View officer</Link>}{entry.entityType === 'Congregation' && <Link to={`/cdsdac/churches/${entry.entityId}`} className="inline-block text-sm font-semibold text-indigo-600">View congregation</Link>}
    </article>)}{!rows.length && <DemoEmpty text="No sample audit entries match these filters." />}
  </DemoPage>
}
export function AdminSettings() {
  const state = useDemo()
  const [value, setValue] = useState(() => ({ ...state.settings }))
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  return <DemoPage title="Settings" description="Browser-local demo preferences. These do not change public website content, production accounts or security settings." actions={<Link to="/cdsdac/periods" className={demoSecondary}>Reporting periods</Link>}><form className="max-w-2xl space-y-5 rounded-xl border border-slate-200 bg-white p-6" onSubmit={event => { event.preventDefault(); try { dispatchDemo({ type: 'settings.save', value }); setError(false); setMessage('Demo settings saved and recorded in the Audit Log.') } catch (cause) { setError(true); setMessage(cause.message) } }}><h2 className="text-lg font-bold">Sample workspace preferences</h2><DemoNotice message={message} error={error} /><DemoField label="District label in demo assignments"><input required className={demoControl} value={value.districtLabel} onChange={event => setValue({ ...value, districtLabel: event.target.value })} /></DemoField><DemoField label="Sample support email (example.com)"><input required type="email" className={demoControl} value={value.supportEmail} onChange={event => setValue({ ...value, supportEmail: event.target.value })} /></DemoField><label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={value.showReminders} onChange={event => setValue({ ...value, showReminders: event.target.checked })} className="h-4 w-4 accent-indigo-600" /> Show sample reporting-period reminders</label><p className="text-xs text-slate-500">The support address appears on demo profiles. Reporting-period reminders appear on the shared Notifications screen; no messages are sent.</p><button className={demoButton}>Save demo settings</button></form></DemoPage>
}
