import { ActionButton, ActionForm } from '../../components/ActionControls'
import WebsitePermissions from './WebsitePermissions';
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { assignmentLabel as roleLabel, assignmentScope, officerName, SAMPLE_DISTRICT_ID } from '../../demo/adminModel'
import { demoRoles, isDepartmentRole, isLocalRole, roleFor } from '../../demo/roleConfig'

function AccountForm({ officer, onClose }) {
  const state = useDemo()
  const [value, setValue] = useState(() => officer ? {
    id: officer.id,
    revision: officer.revision,
    name: officerName(state, officer) ?? '',
    email: officer.email ?? '',
    status: officer.status ?? 'Active',
    congregationId: officer.congregationId ?? '',
    notes: officer.notes ?? '',
  } : { name: '', email: '', status: 'Active', congregationId: '', notes: '' })
  const [error, setError] = useState('')
  return <DemoDialog title={officer ? 'Edit account' : 'Add account'} onClose={onClose}><ActionForm className="space-y-5" onSubmit={async event => {
    event.preventDefault()
    try { const saved = await dispatchDemo({ type: 'officer.save', value }); if (!saved) { setError('Unable to save. Please check the error and retry.'); return } onClose(saved.id) } catch (cause) { setError(cause.message) }
  }}><p className="text-sm leading-relaxed text-slate-500">Account changes are saved to the server. Role assignments are managed separately.</p><DemoNotice error message={error} />
    <DemoField label="officer name"><input required className={demoControl} value={value.name} onChange={event => setValue({ ...value, name: event.target.value })} /></DemoField>
    <DemoField label="email (example.com)"><input required type="email" className={demoControl} placeholder="officer@example.com" value={value.email} onChange={event => setValue({ ...value, email: event.target.value })} /></DemoField>
    {!officer && <DemoField label="Initial password"><input required type="password" minLength={12} autoComplete="new-password" className={demoControl} value={value.password || ''} onChange={event => setValue({ ...value, password: event.target.value })} /></DemoField>}
    <DemoField label="Home congregation (does not grant a role)"><select className={demoControl} value={value.congregationId} onChange={event => setValue({ ...value, congregationId: event.target.value })}><option value="">Not specified</option>{state.congregations.map(congregation => <option key={congregation.id} value={congregation.id}>{congregation.name}</option>)}</select></DemoField>
    <DemoField label="account status"><select className={demoControl} value={value.status} onChange={event => setValue({ ...value, status: event.target.value })}><option>Active</option><option>Suspended</option></select></DemoField>
    <DemoField label="notes"><textarea rows={3} className={demoControl} value={value.notes} onChange={event => setValue({ ...value, notes: event.target.value })} /></DemoField>
    <div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</ActionButton><ActionButton className={demoButton}>Save account</ActionButton></div>
  </ActionForm>{officer && <AccountRoleEditor officer={officer} onClose={onClose} />}</DemoDialog>
}

function Directory({ accounts }) {
  const state = useDemo()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const rows = state.officers.filter(officer => `${officerName(state, officer)} ${officer.email}`.toLowerCase().includes(search.toLowerCase()) && (!status || officer.status === status))
  return <DemoPage title={accounts ? 'User Accounts' : 'Officer directory'} description="officer accounts and their assignments. A single officer can hold more than one scoped role." actions={<><Link className={demoSecondary} to={accounts ? '/cdsdac/officers' : '/cdsdac/users'}>{accounts ? 'Officer directory' : 'User accounts'}</Link><ActionButton className={demoButton} onClick={() => setAdding(true)}><Plus size={16} /> Add account</ActionButton></>}>
    <DemoStats items={[["accounts", state.officers.length], ['Active accounts', state.officers.filter(row => row.status === 'Active').length], ['Officers with multiple roles', state.officers.filter(officer => state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active').length > 1).length]]} />

    <div className="flex flex-wrap gap-3"><input aria-label="Search officer accounts" className={`${demoControl} max-w-md`} placeholder="Search  name or email…" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filter account status" className={`${demoControl} max-w-44`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option><option>Active</option><option>Suspended</option></select></div>
    {rows.length ? <DemoTable headings={['officer', 'status', 'Active roles', 'Details']}>{rows.map(officer => {
      const assignments = state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active')
      return <tr key={officer.id}><td className="max-w-xs whitespace-normal px-5 py-4"><p className="font-semibold">{officerName(state, officer)}</p><p className="mt-1 break-all text-xs text-slate-500">{officer.email}</p></td><td className="px-5 py-4"><DemoStatus value={officer.status} /></td><td className="max-w-sm whitespace-normal px-5 py-4"><p className="font-semibold">{assignments.length}</p><p className="mt-1 text-xs leading-relaxed text-slate-500">{assignments.map(row => roleLabel(row, state)).join(' · ') || 'No active assignments'}</p></td><td className="px-5 py-4"><Link to={`/cdsdac/officers/${encodeURIComponent(officer.id)}`} className="font-semibold text-indigo-600">View officer</Link></td></tr>
    })}</DemoTable> : <DemoEmpty text="No  officer accounts match these filters." />}
    {adding && <AccountForm onClose={id => { setAdding(false); if (id) navigate(`/cdsdac/officers/${encodeURIComponent(id)}`) }} />}
  </DemoPage>
}
export function UserAccounts() { return <Directory accounts /> }
export function OfficerDirectory() { return <Directory accounts={false} /> }

function AccountRoleEditor({ officer, onClose }) {
  const state = useDemo()
  const assignments = state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active')
  const [selectedId, setSelectedId] = useState(assignments[0]?.id || '')
  const assignment = assignments.find(row => row.id === selectedId) || assignments[0]
  return <section className="mt-6 space-y-4 border-t border-slate-200 pt-6">
    <h3 className="text-lg font-bold text-slate-900">Role and scope</h3>
    {assignments.length > 1 && <DemoField label="Assignment to edit"><select aria-label="Assignment to edit" className={demoControl} value={assignment?.id || ''} onChange={event => setSelectedId(event.target.value)}>{assignments.map(row => <option key={row.id} value={row.id}>{roleLabel(row, state)}</option>)}</select></DemoField>}
    <AssignmentEditor key={`${assignment?.id || 'new'}:${assignment?.revision || 1}`} officer={officer} assignment={assignment} onClose={saved => onClose(saved ? officer.id : undefined)} />
  </section>
}

function AssignmentForm({ officer, onClose }) {
  return <DemoDialog title="Assign an additional role" onClose={onClose}><AssignmentEditor officer={officer} onClose={onClose} /></DemoDialog>
}

function AssignmentEditor({ officer, assignment, onClose }) {
  const state = useDemo()
  const [value, setValue] = useState({ officerId: officer.id, role: assignment?.role || 'district-department-leader', districtId: assignment?.districtId || state.session.districtId || state.districts[0]?.id || SAMPLE_DISTRICT_ID, churchId: assignment?.churchId || '', departmentId: assignment?.departmentId || '' })
  const [error, setError] = useState('')
  const role = roleFor(value.role)
  return <ActionForm className="space-y-5" onSubmit={async event => { event.preventDefault(); try { const saved = await dispatchDemo({ type: assignment ? 'assignment.update' : 'assignment.assign', assignmentId: assignment?.id, revision: assignment?.revision, value }); if (!saved) { setError('Unable to save this role. Check the message above and retry.'); return } onClose(true) } catch (cause) { setError(cause.message) } }}>
    <p className="text-sm text-slate-500">{assignment ? 'Update this role and its scope. Save these changes separately from the account details.' : `Assign a role to ${officerName(state, officer)}.`} Other assignments remain unchanged.</p><DemoNotice error message={error} />
    <DemoField label="Role"><select aria-label="Role" className={demoControl} value={value.role} onChange={event => setValue({ ...value, role: event.target.value })}>{demoRoles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></DemoField>
    {role.scope !== 'system' ? <DemoField label="District scope"><select aria-label="District scope" required className={demoControl} value={value.districtId} onChange={event => setValue({ ...value, districtId: event.target.value, churchId: '' })}>{state.districts.map(district => <option key={district.id} value={district.id}>{district.name}</option>)}</select></DemoField> : <p className="rounded-lg bg-slate-50 p-3 text-sm">Scope: System administration</p>}
    {isLocalRole(role.id) && <DemoField label="Congregation scope"><select aria-label="Congregation scope" required className={demoControl} value={value.churchId} onChange={event => setValue({ ...value, churchId: event.target.value })}><option value="">Choose a congregation</option>{state.congregations.filter(item => !item.districtId || item.districtId === value.districtId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></DemoField>}
    {isDepartmentRole(role.id) && <DemoField label="Department scope"><select aria-label="Department scope" required className={demoControl} value={value.departmentId} onChange={event => setValue({ ...value, departmentId: event.target.value })}><option value="">Choose a department</option>{state.departments.map(item => <option key={item.id} value={item.id}>{item.fullName === item.name ? item.name : `${item.name} — ${item.fullName}`}</option>)}</select></DemoField>}
    <div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</ActionButton><ActionButton className={demoButton}>{assignment ? 'Save role and scope' : 'Assign role'}</ActionButton></div>
  </ActionForm>
}

function OfficerRecord({ officer }) {
  const state = useDemo()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [revoking, setRevoking] = useState('')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const assignments = state.assignments.filter(row => row.officerId === officer.id)
  return <DemoPage title="Officer details" description="Manage this officer account and its role assignments." actions={<><ActionButton className={demoSecondary} onClick={() => setEditing(true)}>Edit account</ActionButton><ActionButton className={demoButton} disabled={officer.status !== 'Active'} onClick={() => setAssigning(true)}><Plus size={16} /> Assign additional role</ActionButton></>}>
    <Link to="/cdsdac/officers" className="text-sm font-semibold text-indigo-600">← Officer directory</Link><DemoNotice message={message} /><DemoNotice error message={error} />
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{officerName(state, officer)}</h2><DemoStatus value={officer.status} /></div><p className="break-all text-sm text-slate-500">{officer.email}</p><p className="text-sm text-slate-600">Home congregation: {state.congregations.find(row => row.id === officer.congregationId)?.name || 'Not specified'} (does not determine role scope)</p><p className="whitespace-pre-line text-sm text-slate-500">{officer.notes}</p><div className="flex flex-wrap gap-2">{assignments.filter(row => row.status === 'Active').map(row => <span key={row.id} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{roleLabel(row, state)}</span>)}</div>{officer.status === 'Suspended' && <p className="text-sm text-amber-800">account suspended. Its assignment history is retained; activate it to assign another role or preview its assignments.</p>}</section>
    <WebsitePermissions officer={officer} />
    <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Role assignments ({assignments.filter(row => row.status === 'Active').length} active)</h2><Link to={`/cdsdac/audit?entity=${encodeURIComponent(officer.id)}`} className="text-sm font-semibold text-indigo-600">View officer audit entries</Link></div>
      {!assignments.length && <DemoEmpty text="This officer has no roles yet. Assign a role with its appropriate scope." />}
      {assignments.map(row => <article key={row.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{roleLabel(row, state)}</h3><p className="mt-1 text-xs text-slate-500">{roleFor(row.role).name}</p><p className="mt-2 text-sm">Scope: {assignmentScope(row, state)}</p></div><DemoStatus value={row.status} /></div>
        <p className="text-xs text-slate-500">Assigned: {new Date(row.assignedAt).toLocaleString('en-GB')}{row.revokedAt && ` · Revoked: ${new Date(row.revokedAt).toLocaleString('en-GB')}`}</p>
        {row.status === 'Active' ? <div className="flex flex-wrap gap-4"><ActionButton className="text-sm font-semibold text-red-700" onClick={() => { setRevoking(row.id); setReason(''); setError('') }}>Revoke role</ActionButton><ActionButton disabled={officer.status !== 'Active'} className="text-sm font-semibold text-indigo-600 disabled:opacity-40" onClick={async () => { try { await dispatchDemo({ type: 'session', value: { role: row.role, churchId: row.churchId || state.session.churchId, departmentId: row.departmentId || state.session.departmentId, assignmentId: row.id } }); navigate('/cdsdac/dashboard') } catch (cause) { setError(cause.message) } }}>Preview this assignment</ActionButton></div> : <p className="text-sm text-slate-500">Reason: {row.revokeReason}</p>}
        {revoking === row.id && <ActionForm className="space-y-3 rounded-lg bg-red-50 p-4" onSubmit={async event => { event.preventDefault(); try { if (!await dispatchDemo({ type: 'assignment.revoke', assignmentId: row.id, reason })) { setError('Unable to revoke role.'); return } setRevoking(''); setError(''); setMessage('role revoked. Other assignments are unchanged; the Audit Log records this change.') } catch (cause) { setError(cause.message) } }}><p className="text-sm text-red-900">Revoke only this role and scope? Other roles for the officer stay intact.</p><DemoField label="revocation reason"><textarea required className={demoControl} value={reason} onChange={event => setReason(event.target.value)} /></DemoField><div className="flex gap-3"><ActionButton className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white">Confirm revocation</ActionButton><ActionButton type="button" className={demoSecondary} onClick={() => setRevoking('')}>Cancel</ActionButton></div></ActionForm>}
      </article>)}
    </section>
    {editing && <AccountForm officer={officer} onClose={id => { setEditing(false); if (id) setMessage('account updated. A corresponding demo audit entry was created.') }} />}
    {assigning && <AssignmentForm officer={officer} onClose={saved => { setAssigning(false); if (saved) setMessage('Additional role assigned. Existing roles remain intact; the Audit Log records this change.') }} />}
  </DemoPage>
}
export function OfficerDetail() {
  const { id } = useParams()
  const state = useDemo()
  const officer = state.officers.find(item => item.id === id)
  return officer ? <OfficerRecord key={officer.id} officer={officer} /> : <DemoPage title="Officer not found" description="This  officer account is unavailable."><Link to="/cdsdac/officers" className={demoSecondary}>Back to officers</Link></DemoPage>
}

export function RoleAssignments() {
  const state = useDemo()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Active')
  const rows = state.assignments.filter(row => {
    const officer = state.officers.find(item => item.id === row.officerId)
    return (!status || row.status === status) && `${officerName(state, officer)} ${roleFor(row.role).name} ${assignmentScope(row, state)}`.toLowerCase().includes(search.toLowerCase())
  })
  return <DemoPage title="Role Assignments" description="One officer may have several roles. Each assignment has its own district, congregation or department scope." actions={<Link to="/cdsdac/officers" className={demoButton}>Choose an officer to assign a role</Link>}><div className="flex flex-wrap gap-3"><input className={`${demoControl} max-w-md`} aria-label="Search role assignments" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search officer, role or scope…" /><select aria-label="Filter assignment status" className={`${demoControl} max-w-44`} value={status} onChange={event => setStatus(event.target.value)}><option>Active</option><option>Revoked</option><option value="">All assignments</option></select></div>
    {rows.length ? <DemoTable headings={['officer', 'Role', 'Scope', 'Status', 'Manage']}>{rows.map(row => { const officer = state.officers.find(item => item.id === row.officerId); return <tr key={row.id}><td className="px-5 py-4"><p className="font-semibold">{officerName(state, officer)}</p>{officer.status === 'Suspended' && <p className="text-xs text-amber-700">account suspended</p>}</td><td className="px-5 py-4">{roleLabel(row, state)}</td><td className="max-w-xs whitespace-normal px-5 py-4">{assignmentScope(row, state)}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4"><Link to={`/cdsdac/officers/${encodeURIComponent(row.officerId)}`} className="font-semibold text-indigo-600">Manage officer roles</Link></td></tr> })}</DemoTable> : <DemoEmpty text="No role assignments match these filters." />}
  </DemoPage>
}
