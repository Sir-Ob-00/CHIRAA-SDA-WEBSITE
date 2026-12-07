import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { churchName, departmentName, scopedDemo } from '../demo/demoData'
import { roleFor } from '../demo/roleConfig'
import { dispatchDemo, useDemo } from '../demo/demoStore'
import { DemoDialog, DemoEmpty, DemoField, DemoFilters, DemoNotice, DemoPage, DemoScopeFields, DemoStats, DemoStatus, DemoTable } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary, filterDemo, initialFilters } from '../demo/demoUiUtils'

function MemberForm({ member, onClose }) {
  const { session } = useDemo()
  const [value, setValue] = useState(member || { name: '', email: '', churchId: session.churchId, departmentId: session.departmentId, status: 'Active', joinedOn: `${session.periodId}-01`, notes: '' })
  const [error, setError] = useState('')
  return <DemoDialog title={member ? 'Edit sample member' : 'Add sample member'} onClose={onClose}><form className="space-y-5" onSubmit={event => { event.preventDefault(); try { dispatchDemo({ type: 'member', value }); onClose(true) } catch (cause) { setError(cause.message) } }}><p className="text-sm text-slate-500">Use fictional names and example.com email addresses only.</p><DemoNotice message={error} error /><DemoScopeFields value={value} onChange={setValue} /><DemoField label="Sample member name"><input required className={demoControl} value={value.name} onChange={event => setValue({ ...value, name: event.target.value })} placeholder="Demo Member 013" /></DemoField><DemoField label="Sample email (optional)"><input type="email" className={demoControl} value={value.email} onChange={event => setValue({ ...value, email: event.target.value })} placeholder="member13@example.com" /></DemoField><DemoField label="Registration date"><input required type="date" className={demoControl} value={value.joinedOn || ''} onChange={event => setValue({ ...value, joinedOn: event.target.value })} /></DemoField><DemoField label="Fictional member notes"><textarea className={demoControl} value={value.notes || ''} onChange={event => setValue({ ...value, notes: event.target.value })} /></DemoField><DemoField label="Status"><select className={demoControl} value={value.status} onChange={event => setValue({ ...value, status: event.target.value })}><option>Active</option><option>Inactive</option></select></DemoField><div className="flex justify-end gap-3"><button type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</button><button className={demoButton}>Save sample member</button></div></form></DemoDialog>
}
export default function Members() {
  const state = useDemo()
  const members = scopedDemo(state).members
  const [filters, setFilters] = useState(initialFilters)
  const [editing, setEditing] = useState(null)
  const [status, setStatus] = useState('')
  const rows = filterDemo(members, filters, row => row.name + ' ' + row.email)
  return <DemoPage title="Sample membership" description="Fictional member register for your selected demo congregation. Inactive members remain in the registered total." actions={roleFor(state.session.role).memberWrite && <button className={demoButton} onClick={() => setEditing('new')}><Plus size={16} /> Add sample member</button>}><DemoNotice message={status} /><DemoStats items={[["Sample members", members.length], ['Active', members.filter(row => row.status === 'Active').length], ['Inactive', members.filter(row => row.status === 'Inactive').length]]} /><DemoFilters filters={filters} setFilters={setFilters} statusOptions={['Active', 'Inactive']} />{rows.length ? <DemoTable headings={['Sample member', 'Church', 'Department', 'Status', 'Action']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4"><p className="font-semibold">{row.name}</p><p className="mt-1 text-xs text-slate-500">{row.email || 'No sample email'}</p></td><td className="px-5 py-4">{churchName(row.churchId, state)}</td><td className="px-5 py-4">{departmentName(row.departmentId)}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="space-x-3 px-5 py-4"><Link className="font-semibold text-indigo-600" to={`/cdsdac/members/${row.id}`}>View member</Link>{roleFor(state.session.role).memberWrite ? <button className="font-semibold text-indigo-600" onClick={() => setEditing(row)}>Edit</button> : <span className="text-slate-400">View only</span>}</td></tr>)}</DemoTable> : <DemoEmpty text="No sample members match these filters." />}{editing && <MemberForm member={editing === 'new' ? null : editing} onClose={saved => { setEditing(null); if (saved) setStatus('Sample membership record saved in this browser.') }} />}</DemoPage>
}

export function MemberDetails() {
  const { id } = useParams()
  const state = useDemo()
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState('')
  const member = scopedDemo(state).members.find(row => row.id === id)
  if (!member) return <DemoPage title="Member not found" description="This sample member is unavailable in your selected congregation."><Link to="/cdsdac/members" className={demoSecondary}>Back to members</Link></DemoPage>
  const baptism = state.baptisms.find(row => row.memberId === member.id && row.churchId === member.churchId)
  return <DemoPage title="Member details" description="A fictional membership record. Changes are shared with this congregation?s clerk dashboard." actions={roleFor(state.session.role).memberWrite && <button className={demoButton} onClick={() => setEditing(true)}>Edit sample member</button>}>
    <Link to="/cdsdac/members" className="text-sm font-semibold text-indigo-600">Back to members</Link><DemoNotice message={message} />
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-bold">{member.name}</h2><DemoStatus value={member.status} /></div><dl className="grid gap-5 text-sm sm:grid-cols-2">{[['Congregation', churchName(member.churchId, state)], ['Department', departmentName(member.departmentId)], ['Sample email', member.email || 'Not provided'], ['Registered on', member.joinedOn], ['Baptism recorded', baptism?.date || 'No sample baptism record'], ['Fictional notes', member.notes || 'Not provided']].map(([label, value]) => <div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-line font-medium">{value}</dd></div>)}</dl></section>
    {editing && <MemberForm member={member} onClose={saved => { setEditing(false); if (saved) setMessage('Sample member updated. The register and live congregation figures reflect the change.') }} />}
  </DemoPage>
}
