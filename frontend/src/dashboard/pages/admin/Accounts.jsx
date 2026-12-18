import { AdminPasswordRecovery } from '../../components/PasswordSecurity'
import AssignmentScope from '../../components/AssignmentScope'
import { ActionButton, ActionForm } from '../../components/ActionControls'
import WebsitePermissions from './WebsitePermissions';
import AccountCard from '../../components/AccountCard'
import UserProfileDetails from '../../components/UserProfileDetails'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, ShieldCheck } from 'lucide-react'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoRestricted, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { assignmentLabel as roleLabel, assignmentScope, assignmentScopeDetails, officerName, SAMPLE_DISTRICT_ID } from '../../demo/adminModel'
import { demoRoles, isDepartmentRole, isLocalRole, roleFor, roleScopeLabel } from '../../demo/roleConfig'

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
  const [editing, setEditing] = useState(null)
  const rows = state.officers.filter(officer => `${officerName(state, officer)} ${officer.email}`.toLowerCase().includes(search.toLowerCase()) && (!status || officer.status === status))
  return <DemoPage title={accounts ? 'User Accounts' : 'Officer directory'} description={accounts ? 'Manage account details, contact information and sign-in status.' : 'Browse officers and their assigned responsibilities.'} actions={<><Link className={demoSecondary} to={accounts ? '/cdsdac/assignments' : '/cdsdac/users'}>{accounts ? 'Manage role assignments' : 'User accounts'}</Link><ActionButton className={demoButton} onClick={() => setAdding(true)}><Plus size={16} /> Add account</ActionButton></>}>
    <DemoStats items={[["accounts", state.officers.length], ['Active accounts', state.officers.filter(row => row.status === 'Active').length], ['Officers with multiple roles', state.officers.filter(officer => state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active').length > 1).length]]} />

    <div className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-200 bg-white p-4"><label className="min-w-0 flex-1 space-y-2 text-xs font-semibold text-slate-600"><span className="block">Search accounts</span><input aria-label="Search officer accounts" className={demoControl} placeholder="Search by name or email…" value={search} onChange={event => setSearch(event.target.value)} /></label><label className="w-full space-y-2 text-xs font-semibold text-slate-600 sm:w-44"><span className="block">Account status</span><select aria-label="Filter account status" className={demoControl} value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option><option>Active</option><option>Suspended</option></select></label></div>
    {accounts && <div className="flex items-center justify-between gap-3"><h2 className="text-base font-bold text-slate-900">Account profiles</h2><p className="text-xs text-slate-500">{rows.length} {rows.length === 1 ? 'account' : 'accounts'} shown</p></div>}
    {rows.length ? accounts ? <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">{rows.map(officer => <AccountCard key={officer.id} officer={officer} state={state} onEdit={() => setEditing(officer)} />)}</div> : <DemoTable headings={['officer', 'status', 'Active roles', 'Details']}>{rows.map(officer => {
      const assignments = state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active')
      return <tr key={officer.id}><td className="max-w-xs whitespace-normal px-5 py-4"><p className="font-semibold">{officerName(state, officer)}</p><p className="mt-1 break-all text-xs text-slate-500">{officer.email}</p></td><td className="px-5 py-4"><DemoStatus value={officer.status} /></td><td className="max-w-sm whitespace-normal px-5 py-4"><p className="font-semibold">{assignments.length}</p><p className="mt-1 text-xs leading-relaxed text-slate-500">{assignments.map(row => roleLabel(row, state)).join(' · ') || 'No active assignments'}</p></td><td className="px-5 py-4"><Link to={`/cdsdac/officers/${encodeURIComponent(officer.id)}`} className="font-semibold text-indigo-600">View officer</Link></td></tr>
    })}</DemoTable> : <DemoEmpty text="No  officer accounts match these filters." />}
    {adding && <AccountForm onClose={id => { setAdding(false); if (id) navigate(`/cdsdac/officers/${encodeURIComponent(id)}`) }} />}
    {editing && <AccountForm officer={editing} onClose={() => setEditing(null)} />}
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

function AssignmentForm({ officer, assignment, onClose }) {
  return <DemoDialog title={assignment ? 'Edit role and scope' : 'Assign an additional role'} onClose={onClose}><AssignmentEditor officer={officer} assignment={assignment} onClose={onClose} /></DemoDialog>
}

function AssignmentEditor({ officer, assignment, onClose }) {
  const state = useDemo()
  const [value, setValue] = useState({ officerId: officer.id, role: assignment?.role || 'district-department-leader', districtId: assignment?.districtId || state.session.districtId || state.districts[0]?.id || SAMPLE_DISTRICT_ID, churchId: assignment?.churchId || '', departmentId: assignment?.departmentId || '' })
  const [error, setError] = useState('')
  const role = roleFor(value.role)
  return <ActionForm className="space-y-5" onSubmit={async event => { event.preventDefault(); try { const saved = await dispatchDemo({ type: assignment ? 'assignment.update' : 'assignment.assign', assignmentId: assignment?.id, revision: assignment?.revision, value }); if (!saved) { setError('Unable to save this role. Check the message above and retry.'); return } onClose(true) } catch (cause) { setError(cause.message) } }}>
    <p className="text-sm text-slate-500">{assignment ? 'Update this role and its scope. Save these changes separately from the account details.' : `Assign a role to ${officerName(state, officer)}.`} Other assignments remain unchanged.</p><DemoNotice error message={error} />
    <DemoField label="Role"><select aria-label="Role" className={demoControl} value={value.role} onChange={event => setValue({ ...value, role: event.target.value })}>{demoRoles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></DemoField>
    <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4"><p className="text-xs font-medium text-indigo-600">Scope category</p><p className="mt-1 text-sm font-bold text-indigo-900">{roleScopeLabel(value.role)}</p></div>
    {role.scope !== 'system' ? <DemoField label="District"><select aria-label="District scope" required className={demoControl} value={value.districtId} onChange={event => setValue({ ...value, districtId: event.target.value, churchId: '' })}>{state.districts.map(district => <option key={district.id} value={district.id}>{state.districts.length === 1 ? 'District' : district.name}</option>)}</select></DemoField> : <p className="rounded-lg bg-slate-50 p-3 text-sm">Scope: System Wide</p>}
    {isLocalRole(role.id) && <DemoField label="Local Church"><select aria-label="Congregation scope" required className={demoControl} value={value.churchId} onChange={event => setValue({ ...value, churchId: event.target.value })}><option value="">Choose a congregation</option>{state.congregations.filter(item => !item.districtId || item.districtId === value.districtId).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></DemoField>}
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
    <Link to="/cdsdac/users" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"><ArrowLeft size={16} /> User Accounts</Link><DemoNotice message={message} /><DemoNotice error message={error} />
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]"><UserProfileDetails officer={officer} state={state} />
    <div className="space-y-6"><WebsitePermissions officer={officer} /><AdminPasswordRecovery key={officer.id} officer={officer} currentOfficerId={state.session.officer.id}/></div></div>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Responsibilities</p><h2 className="mt-1 text-lg font-bold text-slate-900">Role assignments <span className="ml-2 rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">{assignments.filter(row => row.status === 'Active').length} active</span></h2></div><Link to={`/cdsdac/audit?entity=${encodeURIComponent(officer.id)}`} className="text-xs font-semibold text-indigo-600">View activity history</Link></div>
      {!assignments.length && <DemoEmpty text="This officer has no roles yet. Assign a role with its appropriate scope." />}
      {assignments.map(row => <article key={row.id} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="rounded-xl border border-indigo-100 bg-white p-2.5 text-indigo-600"><ShieldCheck size={20} aria-hidden="true" /></span><div><p className="text-xs font-medium text-slate-500">Role:</p><h3 className="mt-1 font-bold text-slate-900">{roleFor(row.role).name}</h3></div></div><DemoStatus value={row.status} /></div>
        <dl className="grid gap-4 border-y border-slate-200/70 py-4 text-sm sm:grid-cols-2"><div><dt className="text-xs font-medium text-slate-500">Scope:</dt><dd className="mt-1 break-words font-medium text-slate-800"><AssignmentScope assignment={row} state={state} /></dd></div><div><dt className="text-xs font-medium text-slate-500">Assigned:</dt><dd className="mt-1 font-medium text-slate-800">{row.assignedAt ? new Date(row.assignedAt).toLocaleString('en-GB') : 'Not recorded'}</dd></div>{row.revokedAt && <div><dt className="text-xs font-medium text-slate-500">Revoked:</dt><dd className="mt-1 text-slate-800">{new Date(row.revokedAt).toLocaleString('en-GB')}</dd></div>}</dl>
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

export function AddRoleAssignment() {
  const state = useDemo()
  const navigate = useNavigate()
  const [officerId, setOfficerId] = useState('')
  const officers = state.officers.filter(officer => officer.status === 'Active')
  const officer = officers.find(row => row.id === officerId)
  if (state.session.role !== 'system-admin') return <DemoRestricted />
  return <DemoPage title="Add role assignment" description="Choose an officer, then assign a responsibility and its district, congregation or department scope.">
    <Link className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600" to="/cdsdac/assignments"><ArrowLeft size={16} />Role Assignments</Link>
    <section className="max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">New responsibility</p><h2 className="mt-1 text-xl font-bold text-slate-900">Assign a role</h2></div>
      <DemoField label="Select officer"><select aria-label="Select officer" className={demoControl} value={officerId} onChange={event => setOfficerId(event.target.value)}><option value="">Choose an active officer</option>{officers.map(row => <option key={row.id} value={row.id}>{officerName(state, row)} · {row.email}</option>)}</select></DemoField>
      {!officers.length && <DemoEmpty text="No active officers are available for a role assignment." />}
      {officer ? <div className="border-t border-slate-100 pt-6"><AssignmentEditor key={officer.id} officer={officer} onClose={saved => navigate(saved ? `/cdsdac/assignments/officers/${encodeURIComponent(officer.id)}` : '/cdsdac/assignments')} /></div> : <p className="rounded-xl bg-indigo-50 p-4 text-sm leading-relaxed text-indigo-800">Select an officer to choose their role and scope.</p>}
    </section>
  </DemoPage>
}

export function OfficerRoles() {
  const state = useDemo()
  const { id } = useParams()
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [revoking, setRevoking] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const officer = state.officers.find(row => row.id === id)
  if (state.session.role !== 'system-admin') return <DemoRestricted />
  if (!officer) return <DemoPage title="Officer unavailable" description="This officer is not available for role management."><Link className={demoSecondary} to="/cdsdac/assignments">Back to Role Assignments</Link></DemoPage>
  const assignments = state.assignments.filter(row => row.officerId === officer.id)
  return <DemoPage title="Manage officer roles" description="Assign responsibilities, change scopes and revoke roles for this officer." actions={<ActionButton className={demoButton} disabled={officer.status !== 'Active'} onClick={() => setAdding(true)}><Plus size={16} />Assign additional role</ActionButton>}>
    <Link className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600" to="/cdsdac/assignments"><ArrowLeft size={16} />Role Assignments</Link>
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-6"><div><p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Managing responsibilities for</p><h2 className="mt-2 text-xl font-bold text-slate-900">{officerName(state, officer)}</h2><p className="mt-1 break-all text-sm text-slate-500">{officer.email}</p></div><span className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700">{assignments.filter(row => row.status === 'Active').length} active roles</span></section>
    <DemoNotice error message={error} />
    {!assignments.length && <DemoEmpty text="No roles assigned. Use Assign additional role to add a responsibility." />}
    <div className="grid items-start gap-5 lg:grid-cols-2">{assignments.map(row => <article key={row.id} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3"><span className="rounded-xl bg-indigo-50 p-3 text-indigo-600"><ShieldCheck size={22} /></span><DemoStatus value={row.status} /></div>
      <dl className="space-y-4"><div><dt className="text-xs text-slate-500">Role:</dt><dd className="mt-1 font-bold text-slate-900">{roleFor(row.role).name}</dd></div><div><dt className="text-xs text-slate-500">Scope:</dt><dd className="mt-1 text-sm font-medium text-slate-700"><AssignmentScope assignment={row} state={state} /></dd></div></dl>
      {row.status === 'Active' ? <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-4"><ActionButton className={demoSecondary} onClick={() => setEditing(row)}>Edit role and scope</ActionButton><ActionButton className="rounded-lg px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => { setRevoking(row.id); setReason(''); setError('') }}>Revoke role</ActionButton></div> : <p className="text-sm text-slate-500">Revocation reason: {row.revokeReason || 'Not recorded'}</p>}
      {revoking === row.id && <ActionForm className="space-y-3 rounded-xl bg-red-50 p-4" onSubmit={async event => {
        event.preventDefault()
        const saved = await dispatchDemo({ type: 'assignment.revoke', assignmentId: row.id, reason })
        if (saved) { setRevoking(''); setReason('') } else setError('Unable to revoke this role. Please check the error above.')
      }}><DemoField label="Reason for revoking this role"><textarea required className={demoControl} value={reason} onChange={event => setReason(event.target.value)} /></DemoField><div className="flex flex-wrap gap-3"><ActionButton className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white">Confirm revocation</ActionButton><ActionButton type="button" className={demoSecondary} onClick={() => setRevoking('')}>Cancel</ActionButton></div></ActionForm>}
    </article>)}</div>
    {editing && <AssignmentForm officer={officer} assignment={editing} onClose={() => setEditing(null)} />}
    {adding && <AssignmentForm officer={officer} onClose={() => setAdding(false)} />}
  </DemoPage>
}

export function RoleAssignments() {
  const state = useDemo()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Active')
  const rows = state.assignments.filter(row => {
    const officer = state.officers.find(item => item.id === row.officerId)
    return (!status || row.status === status) && `${officerName(state, officer)} ${roleFor(row.role).name} ${assignmentScope(row, state)} ${assignmentScopeDetails(row, state)}`.toLowerCase().includes(search.toLowerCase())
  })
  return <DemoPage title="Role Assignments" description="One officer may have several roles. Each assignment has its own district, congregation or department scope." actions={<Link to="/cdsdac/assignments/new" className={demoButton}><Plus size={16} /> Add role assignment</Link>}><div className="flex flex-wrap gap-3"><input className={`${demoControl} max-w-md`} aria-label="Search role assignments" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search officer, role or scope…" /><select aria-label="Filter assignment status" className={`${demoControl} max-w-44`} value={status} onChange={event => setStatus(event.target.value)}><option>Active</option><option>Revoked</option><option value="">All assignments</option></select></div>
    {rows.length ? <DemoTable headings={['officer', 'Role', 'Scope', 'Status', 'Manage']}>{rows.map(row => { const officer = state.officers.find(item => item.id === row.officerId); return <tr key={row.id}><td className="px-5 py-4"><p className="font-semibold">{officerName(state, officer)}</p>{officer.status === 'Suspended' && <p className="text-xs text-amber-700">account suspended</p>}</td><td className="px-5 py-4">{roleLabel(row, state)}</td><td className="max-w-xs whitespace-normal px-5 py-4"><AssignmentScope assignment={row} state={state} /></td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4"><Link to={`/cdsdac/assignments/officers/${encodeURIComponent(row.officerId)}`} className="font-semibold text-indigo-600">Manage roles</Link></td></tr> })}</DemoTable> : <DemoEmpty text="No role assignments match these filters." />}
  </DemoPage>
}
