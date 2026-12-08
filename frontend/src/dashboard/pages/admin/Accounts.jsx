import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { assignmentLabel as roleLabel, assignmentScope, DUAL_ROLE_OFFICER_ID, officerName, SAMPLE_DISTRICT_ID } from '../../demo/adminModel'
import { demoRoles, isDepartmentRole, isLocalRole, roleFor } from '../../demo/roleConfig'

function AccountForm({ officer, onClose }) {
  const state = useDemo()
  const [value, setValue] = useState(() => officer ? { ...officer, name: officerName(state, officer) } : { name: '', email: '', status: 'Active', congregationId: '', notes: '' })
  const [error, setError] = useState('')
  return <DemoDialog title={officer ? 'Edit sample account' : 'Add sample account'} onClose={onClose}><form className="space-y-5" onSubmit={event => {
    event.preventDefault()
    try { const id = officer?.id || crypto.randomUUID(); dispatchDemo({ type: 'officer.save', value, id }); onClose(id) } catch (cause) { setError(cause.message) }
  }}><p className="text-sm leading-relaxed text-slate-500">Sample interaction only. No real login, password, invitation or email is created. Role assignments are managed separately.</p><DemoNotice error message={error} />
    <DemoField label="Fictional officer name"><input required className={demoControl} value={value.name} onChange={event => setValue({ ...value, name: event.target.value })} /></DemoField>
    <DemoField label="Sample email (example.com)"><input required type="email" className={demoControl} placeholder="officer@example.com" value={value.email} onChange={event => setValue({ ...value, email: event.target.value })} /></DemoField>
    <DemoField label="Home congregation (does not grant a role)"><select className={demoControl} value={value.congregationId} onChange={event => setValue({ ...value, congregationId: event.target.value })}><option value="">Not specified</option>{state.congregations.map(congregation => <option key={congregation.id} value={congregation.id}>{congregation.name}</option>)}</select></DemoField>
    <DemoField label="Sample account status"><select className={demoControl} value={value.status} onChange={event => setValue({ ...value, status: event.target.value })}><option>Active</option><option>Suspended</option></select></DemoField>
    <DemoField label="Sample notes"><textarea rows={3} className={demoControl} value={value.notes} onChange={event => setValue({ ...value, notes: event.target.value })} /></DemoField>
    <div className="flex justify-end gap-3"><button type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</button><button className={demoButton}>Save sample account</button></div>
  </form></DemoDialog>
}

function Directory({ accounts }) {
  const state = useDemo()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const rows = state.officers.filter(officer => `${officerName(state, officer)} ${officer.email}`.toLowerCase().includes(search.toLowerCase()) && (!status || officer.status === status))
  return <DemoPage title={accounts ? 'User Accounts' : 'Officer directory'} description="Fictional officer accounts and their sample assignments. A single officer can hold more than one scoped role." actions={<><Link className={demoSecondary} to={accounts ? '/cdsdac/officers' : '/cdsdac/users'}>{accounts ? 'Officer directory' : 'User accounts'}</Link><button className={demoButton} onClick={() => setAdding(true)}><Plus size={16} /> Add sample account</button></>}>
    <DemoStats items={[["Sample accounts", state.officers.length], ['Active accounts', state.officers.filter(row => row.status === 'Active').length], ['Officers with multiple roles', state.officers.filter(officer => state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active').length > 1).length]]} />
    <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-5 text-sm text-indigo-900"><strong>Multi-role example:</strong> {officerName(state, state.officers.find(row => row.id === DUAL_ROLE_OFFICER_ID))}. Current active roles: {state.assignments.filter(row => row.officerId === DUAL_ROLE_OFFICER_ID && row.status === 'Active').map(row => `${roleLabel(row, state)} (${assignmentScope(row, state)})`).join(' + ') || 'None'}. <Link to={`/cdsdac/officers/${encodeURIComponent(DUAL_ROLE_OFFICER_ID)}`} className="ml-1 font-semibold underline">Open the sample officer</Link></div>
    <div className="flex flex-wrap gap-3"><input aria-label="Search officer accounts" className={`${demoControl} max-w-md`} placeholder="Search fictional name or email…" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filter account status" className={`${demoControl} max-w-44`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option><option>Active</option><option>Suspended</option></select></div>
    {rows.length ? <DemoTable headings={['Fictional officer', 'Sample status', 'Active roles', 'Details']}>{rows.map(officer => {
      const assignments = state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active')
      return <tr key={officer.id}><td className="max-w-xs whitespace-normal px-5 py-4"><p className="font-semibold">{officerName(state, officer)}</p><p className="mt-1 break-all text-xs text-slate-500">{officer.email}</p></td><td className="px-5 py-4"><DemoStatus value={officer.status} /></td><td className="max-w-sm whitespace-normal px-5 py-4"><p className="font-semibold">{assignments.length}</p><p className="mt-1 text-xs leading-relaxed text-slate-500">{assignments.map(row => roleLabel(row, state)).join(' · ') || 'No active assignments'}</p></td><td className="px-5 py-4"><Link to={`/cdsdac/officers/${encodeURIComponent(officer.id)}`} className="font-semibold text-indigo-600">View officer</Link></td></tr>
    })}</DemoTable> : <DemoEmpty text="No fictional officer accounts match these filters." />}
    {adding && <AccountForm onClose={id => { setAdding(false); if (id) navigate(`/cdsdac/officers/${encodeURIComponent(id)}`) }} />}
  </DemoPage>
}
export function UserAccounts() { return <Directory accounts /> }
export function OfficerDirectory() { return <Directory accounts={false} /> }

function AssignmentForm({ officer, onClose }) {
  const state = useDemo()
  const [value, setValue] = useState({ officerId: officer.id, role: 'district-department-leader', districtId: SAMPLE_DISTRICT_ID, churchId: state.congregations[0]?.id || '', departmentId: 'ay' })
  const [error, setError] = useState('')
  const role = roleFor(value.role)
  return <DemoDialog title="Assign an additional sample role" onClose={onClose}><form className="space-y-5" onSubmit={event => { event.preventDefault(); try { dispatchDemo({ type: 'assignment.assign', value }); onClose(true) } catch (cause) { setError(cause.message) } }}>
    <p className="text-sm text-slate-500">Assigning a role to <strong>{officerName(state, officer)}</strong> keeps the officer’s other roles intact. Only sample assignments in this browser change.</p><DemoNotice error message={error} />
    <DemoField label="Demo role to assign"><select className={demoControl} value={value.role} onChange={event => setValue({ ...value, role: event.target.value })}>{demoRoles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></DemoField>
    {role.scope !== 'system' ? <DemoField label="District scope"><select required className={demoControl} value={value.districtId} onChange={event => setValue({ ...value, districtId: event.target.value })}><option value={SAMPLE_DISTRICT_ID}>{state.settings.districtLabel} (sample district)</option></select></DemoField> : <p className="rounded-lg bg-slate-50 p-3 text-sm">Scope: System-wide demo administration</p>}
    {isLocalRole(role.id) && <DemoField label="Congregation scope"><select required className={demoControl} value={value.churchId} onChange={event => setValue({ ...value, churchId: event.target.value })}><option value="">Choose a congregation</option>{state.congregations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></DemoField>}
    {isDepartmentRole(role.id) && <DemoField label="Department scope"><select required className={demoControl} value={value.departmentId} onChange={event => setValue({ ...value, departmentId: event.target.value })}><option value="">Choose a department</option>{state.departments.map(item => <option key={item.id} value={item.id}>{item.fullName === item.name ? item.name : `${item.name} — ${item.fullName}`}</option>)}</select></DemoField>}
    <div className="flex justify-end gap-3"><button type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</button><button className={demoButton}>Assign sample role</button></div>
  </form></DemoDialog>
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
  return <DemoPage title="Officer details" description="Sample account and role changes are frontend interactions only. No real accounts, permissions or invitations are changed." actions={<><button className={demoSecondary} onClick={() => setEditing(true)}>Edit sample account</button><button className={demoButton} disabled={officer.status !== 'Active'} onClick={() => setAssigning(true)}><Plus size={16} /> Assign additional role</button></>}>
    <Link to="/cdsdac/officers" className="text-sm font-semibold text-indigo-600">← Officer directory</Link><DemoNotice message={message} /><DemoNotice error message={error} />
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{officerName(state, officer)}</h2><DemoStatus value={officer.status} /></div><p className="break-all text-sm text-slate-500">{officer.email}</p><p className="text-sm text-slate-600">Home congregation: {state.congregations.find(row => row.id === officer.congregationId)?.name || 'Not specified'} (does not determine role scope)</p><p className="whitespace-pre-line text-sm text-slate-500">{officer.notes}</p><div className="flex flex-wrap gap-2">{assignments.filter(row => row.status === 'Active').map(row => <span key={row.id} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{roleLabel(row, state)}</span>)}</div>{officer.status === 'Suspended' && <p className="text-sm text-amber-800">Sample account suspended. Its assignment history is retained; activate it to assign another role or preview its assignments.</p>}</section>
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-bold">Website content assignments</h2><p className="text-sm text-slate-500">Additional permissions on this officer account; officer roles remain unchanged.</p>{(state.contentAssignments || []).filter(row => row.officerId === officer.id).map(row => <p key={row.id} className="text-sm">{row.permission === 'district-editor' ? 'Designated district website editor' : `Local contributor - ${state.congregations.find(church => church.id === row.churchId)?.name || row.churchId} - read-only preview`} - {row.status}</p>)}{!(state.contentAssignments || []).some(row => row.officerId === officer.id) && <p className="text-sm">No additional content assignment.</p>}</section>
    <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Role assignments ({assignments.filter(row => row.status === 'Active').length} active)</h2><Link to={`/cdsdac/audit?entity=${encodeURIComponent(officer.id)}`} className="text-sm font-semibold text-indigo-600">View officer audit entries</Link></div>
      {!assignments.length && <DemoEmpty text="This sample officer has no roles yet. Assign a role with its appropriate scope." />}
      {assignments.map(row => <article key={row.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{roleLabel(row, state)}</h3><p className="mt-1 text-xs text-slate-500">{roleFor(row.role).name}</p><p className="mt-2 text-sm">Scope: {assignmentScope(row, state)}</p></div><DemoStatus value={row.status} /></div>
        <p className="text-xs text-slate-500">Assigned: {new Date(row.assignedAt).toLocaleString('en-GB')}{row.revokedAt && ` · Revoked: ${new Date(row.revokedAt).toLocaleString('en-GB')}`}</p>
        {row.status === 'Active' ? <div className="flex flex-wrap gap-4"><button className="text-sm font-semibold text-red-700" onClick={() => { setRevoking(row.id); setReason(''); setError('') }}>Revoke sample role</button><button disabled={officer.status !== 'Active'} className="text-sm font-semibold text-indigo-600 disabled:opacity-40" onClick={() => { try { dispatchDemo({ type: 'session', value: { role: row.role, churchId: row.churchId || state.session.churchId, departmentId: row.departmentId || state.session.departmentId, assignmentId: row.id } }); navigate('/cdsdac/dashboard') } catch (cause) { setError(cause.message) } }}>Preview this assignment</button></div> : <p className="text-sm text-slate-500">Reason: {row.revokeReason}</p>}
        {revoking === row.id && <form className="space-y-3 rounded-lg bg-red-50 p-4" onSubmit={event => { event.preventDefault(); try { dispatchDemo({ type: 'assignment.revoke', assignmentId: row.id, reason }); setRevoking(''); setError(''); setMessage('Sample role revoked. Other assignments are unchanged; the demo Audit Log records this change.') } catch (cause) { setError(cause.message) } }}><p className="text-sm text-red-900">Revoke only this role and scope? Other sample roles for the officer stay intact.</p><DemoField label="Sample revocation reason"><textarea required className={demoControl} value={reason} onChange={event => setReason(event.target.value)} /></DemoField><div className="flex gap-3"><button className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white">Confirm sample revocation</button><button type="button" className={demoSecondary} onClick={() => setRevoking('')}>Cancel</button></div></form>}
      </article>)}
    </section>
    {editing && <AccountForm officer={officer} onClose={id => { setEditing(false); if (id) setMessage('Sample account updated. A corresponding demo audit entry was created.') }} />}
    {assigning && <AssignmentForm officer={officer} onClose={saved => { setAssigning(false); if (saved) setMessage('Additional sample role assigned. Existing roles remain intact; the demo Audit Log records this change.') }} />}
  </DemoPage>
}
export function OfficerDetail() {
  const { id } = useParams()
  const state = useDemo()
  const officer = state.officers.find(item => item.id === id)
  return officer ? <OfficerRecord key={officer.id} officer={officer} /> : <DemoPage title="Officer not found" description="This fictional officer account is unavailable."><Link to="/cdsdac/officers" className={demoSecondary}>Back to officers</Link></DemoPage>
}

export function RoleAssignments() {
  const state = useDemo()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('Active')
  const rows = state.assignments.filter(row => {
    const officer = state.officers.find(item => item.id === row.officerId)
    return (!status || row.status === status) && `${officerName(state, officer)} ${roleFor(row.role).name} ${assignmentScope(row, state)}`.toLowerCase().includes(search.toLowerCase())
  })
  return <DemoPage title="Role Assignments" description="One sample officer may have several roles. Each assignment has its own district, congregation or department scope." actions={<Link to="/cdsdac/officers" className={demoButton}>Choose an officer to assign a role</Link>}><div className="flex flex-wrap gap-3"><input className={`${demoControl} max-w-md`} aria-label="Search role assignments" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search officer, role or scope…" /><select aria-label="Filter assignment status" className={`${demoControl} max-w-44`} value={status} onChange={event => setStatus(event.target.value)}><option>Active</option><option>Revoked</option><option value="">All assignments</option></select></div>
    {rows.length ? <DemoTable headings={['Sample officer', 'Role', 'Scope', 'Status', 'Manage']}>{rows.map(row => { const officer = state.officers.find(item => item.id === row.officerId); return <tr key={row.id}><td className="px-5 py-4"><p className="font-semibold">{officerName(state, officer)}</p>{officer.status === 'Suspended' && <p className="text-xs text-amber-700">Sample account suspended</p>}</td><td className="px-5 py-4">{roleLabel(row, state)}</td><td className="max-w-xs whitespace-normal px-5 py-4">{assignmentScope(row, state)}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4"><Link to={`/cdsdac/officers/${encodeURIComponent(row.officerId)}`} className="font-semibold text-indigo-600">Manage officer roles</Link></td></tr> })}</DemoTable> : <DemoEmpty text="No sample role assignments match these filters." />}
  </DemoPage>
}
