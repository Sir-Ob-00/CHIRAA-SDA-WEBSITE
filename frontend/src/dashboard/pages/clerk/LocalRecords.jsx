import { ActionButton, ActionForm } from '../../components/ActionControls'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DemoDialog, DemoEmpty, DemoField, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { churchName } from '../../demo/demoData'
import { averageAttendance, quarterForPeriod, quarterLabel, transferStatuses } from '../../demo/clerkModel'

function BaptismForm({ onClose }) {
  const state = useDemo()
  const members = state.members.filter(member => member.churchId === state.session.churchId && !state.baptisms.some(row => row.memberId === member.id))
  const activeQuarter = state.reportingQuarters.find(row => row.id === quarterForPeriod(state.session.periodId))
  const [value, setValue] = useState({ churchId: state.session.churchId, memberId: members[0]?.id || '', date: activeQuarter?.startsOn || '', notes: '' })
  const [error, setError] = useState('')
  return <DemoDialog title="Record baptism" onClose={onClose}><ActionForm className="space-y-5" onSubmit={async event => { event.preventDefault(); const saved = await dispatchDemo({ type: 'clerk.baptism', value }); if (!saved) { setError('Unable to save the baptism record.'); return } onClose(true) }}><DemoNotice message={error} error /><p className="text-sm text-slate-500">Records a baptism for a member already in this congregation’s register. It does not automatically add or transfer a member.</p><DemoField label="Member"><select required className={demoControl} value={value.memberId} onChange={event => setValue({ ...value, memberId: event.target.value })}><option value="">Select a member</option>{members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</select></DemoField>{!members.length && <p className="text-sm text-amber-700">No eligible members are available.</p>}<DemoField label="Baptism date"><input required type="date" className={demoControl} value={value.date} onChange={event => setValue({ ...value, date: event.target.value })} /></DemoField><DemoField label="Notes"><textarea className={demoControl} value={value.notes} onChange={event => setValue({ ...value, notes: event.target.value })} /></DemoField><div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</ActionButton><ActionButton disabled={!members.length} className={demoButton}>Save baptism</ActionButton></div></ActionForm></DemoDialog>
}
export function Baptisms() {
  const state = useDemo()
  const [all, setAll] = useState(false)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')
  const quarter = state.reportingQuarters.find(row => row.id === quarterForPeriod(state.session.periodId))
  const rows = state.baptisms.filter(row => row.churchId === state.session.churchId && (all || (row.date >= quarter.startsOn && row.date <= quarter.endsOn))).slice().sort((a, b) => b.date.localeCompare(a.date))
  return <DemoPage title="Baptisms" description={`Baptism records for ${churchName(state.session.churchId, state)}. ${quarter?.label || state.session.periodId}.`} actions={<ActionButton className={demoButton} onClick={() => setAdding(true)}>Record baptism</ActionButton>}><DemoNotice message={message} /><label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={all} onChange={event => setAll(event.target.checked)} /> Show all baptism history</label>{rows.length ? <DemoTable headings={['Member', 'Date', 'Notes', 'Member details']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4 font-semibold">{state.members.find(member => member.id === row.memberId)?.name || 'Member record'}</td><td className="px-5 py-4">{row.date}</td><td className="max-w-sm whitespace-normal px-5 py-4 text-slate-500">{row.notes || 'No notes'}</td><td className="px-5 py-4"><Link to={`/cdsdac/members/${row.memberId}`} className="font-semibold text-indigo-600">View member</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No baptism records for this congregation in the selected period." />}{adding && <BaptismForm onClose={saved => { setAdding(false); if (saved) setMessage('Baptism record saved.') }} />}</DemoPage>
}

function AttendanceForm({ onClose }) {
  const state = useDemo()
  const [value, setValue] = useState({ churchId: state.session.churchId, date: `${state.session.periodId}-07`, service: 'Divine Service', adults: 0, children: 0, visitors: 0, notes: '' })
  const [error, setError] = useState('')
  return <DemoDialog title="Record attendance" onClose={onClose}><ActionForm className="space-y-5" onSubmit={async event => { event.preventDefault(); const saved = await dispatchDemo({ type: 'clerk.attendance', value }); if (!saved) { setError('Unable to save the attendance record.'); return } onClose(true) }}><DemoNotice error message={error} /><DemoField label="Service date"><input required type="date" className={demoControl} value={value.date} onChange={event => setValue({ ...value, date: event.target.value })} /></DemoField><DemoField label="Service"><select className={demoControl} value={value.service} onChange={event => setValue({ ...value, service: event.target.value })}><option>Sabbath School</option><option>Divine Service</option><option>Midweek</option></select></DemoField><p className="text-xs text-slate-500">Use separate counts for adults, children and visitors. Do not count visitors twice.</p><div className="grid gap-3 sm:grid-cols-3">{[['adults', 'Adults'], ['children', 'Children'], ['visitors', 'Visitors']].map(([key, label]) => <DemoField key={key} label={label}><input required type="number" min="0" step="1" className={demoControl} value={value[key]} onChange={event => setValue({ ...value, [key]: event.target.value })} /></DemoField>)}</div><p className="text-sm font-semibold">Service total: {Number(value.adults) + Number(value.children) + Number(value.visitors)}</p><DemoField label="Notes"><textarea className={demoControl} value={value.notes} onChange={event => setValue({ ...value, notes: event.target.value })} /></DemoField><div className="flex justify-end gap-3"><ActionButton type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</ActionButton><ActionButton className={demoButton}>Save attendance</ActionButton></div></ActionForm></DemoDialog>
}
export function Attendance() {
  const state = useDemo()
  const quarterId = quarterForPeriod(state.session.periodId)
  const quarter = state.reportingQuarters.find(row => row.id === quarterId)
  const [all, setAll] = useState(false)
  const [adding, setAdding] = useState(false)
  const [message, setMessage] = useState('')
  const figures = state.clerkFigures
  const rows = state.attendance.filter(row => row.churchId === state.session.churchId && (all || (row.date >= quarter.startsOn && row.date <= quarter.endsOn))).slice().sort((a, b) => b.date.localeCompare(a.date))
  return <DemoPage title="Attendance" description={`Service attendance for ${churchName(state.session.churchId, state)}. Summary cards use ${quarter?.label || quarterLabel(quarterId)}; each service is a separate headcount.`} actions={<ActionButton className={demoButton} onClick={() => setAdding(true)}>Record attendance</ActionButton>}><DemoNotice message={message} /><DemoStats items={[["Services this quarter", figures.attendanceSessions], ['Recorded attendance total', figures.attendanceTotal], ['Average per recorded service', averageAttendance(figures)]]} /><label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={all} onChange={event => setAll(event.target.checked)} /> Show all attendance history</label>{rows.length ? <DemoTable headings={['Date', 'Service', 'Adults', 'Children', 'Visitors', 'Total']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4">{row.date}</td><td className="px-5 py-4 font-semibold">{row.service}</td><td className="px-5 py-4">{row.adults}</td><td className="px-5 py-4">{row.children}</td><td className="px-5 py-4">{row.visitors}</td><td className="px-5 py-4 font-semibold">{Number(row.adults) + Number(row.children) + Number(row.visitors)}</td></tr>)}</DemoTable> : <DemoEmpty text="No recorded services for this congregation in the selected period." />}{adding && <AttendanceForm onClose={saved => { setAdding(false); if (saved) setMessage('Attendance record saved. Existing report snapshots remain unchanged.') }} />}</DemoPage>
}

function TransferRecords({ district }) {
  const state = useDemo()
  const quarter = state.reportingQuarters.find(row => row.id === quarterForPeriod(state.session.periodId))
  const [direction, setDirection] = useState('')
  const [status, setStatus] = useState('')
  const [church, setChurch] = useState('')
  const [all, setAll] = useState(false)
  const rows = state.transfers.filter(row => (district || row.fromChurchId === state.session.churchId || row.toChurchId === state.session.churchId) && (all || (row.date >= quarter.startsOn && row.date <= quarter.endsOn)) && (!status || row.status === status) && (!church || row.fromChurchId === church || row.toChurchId === church) && (!direction || (direction === 'Incoming' ? row.toChurchId === state.session.churchId : row.fromChurchId === state.session.churchId)))
  const congregation = (id, label) => id ? churchName(id, state) : label
  return <DemoPage title={district ? 'Transfer Tracker' : 'Membership Transfers'} description={district ? 'Read-only district register of transfer records. Each shared record is shown once; personal member details are omitted.' : `Incoming and outgoing records for ${churchName(state.session.churchId, state)}.`}>
    <p className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-relaxed text-blue-900">Recorded, In progress, Completed and Withdrawn are illustrative record labels. No approval procedure is assumed or implemented. Transfer records do not automatically change membership figures.</p>
    <div className="flex flex-wrap gap-3">{!district && <select aria-label="Filter transfer direction" className={`${demoControl} max-w-48`} value={direction} onChange={event => setDirection(event.target.value)}><option value="">Incoming & outgoing</option><option>Incoming</option><option>Outgoing</option></select>}{district && <select aria-label="Filter transfer congregation" className={`${demoControl} max-w-56`} value={church} onChange={event => setChurch(event.target.value)}><option value="">All congregations</option>{state.congregations.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select>}<select aria-label="Filter transfer status" className={`${demoControl} max-w-48`} value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{transferStatuses.map(label => <option key={label}>{label}</option>)}</select></div>
    <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={all} onChange={event => setAll(event.target.checked)} /> Show all transfer history</label>
    {rows.length ? <DemoTable headings={district ? ['Reference', 'From', 'To', 'Recorded', 'status'] : ['Direction', 'member', 'From / to', 'Recorded', 'status']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4 font-semibold">{district ? row.id.toUpperCase() : row.toChurchId === state.session.churchId ? 'Incoming' : 'Outgoing'}</td>{!district && <td className="px-5 py-4">{row.memberName}</td>}<td className="max-w-xs whitespace-normal px-5 py-4">{congregation(row.fromChurchId, row.fromLabel)}{!district && <p className="mt-1 text-xs text-slate-500">To: {congregation(row.toChurchId, row.toLabel)}</p>}</td>{district && <td className="max-w-xs whitespace-normal px-5 py-4">{congregation(row.toChurchId, row.toLabel)}</td>}<td className="px-5 py-4">{row.date}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td></tr>)}</DemoTable> : <DemoEmpty text="No transfer records match this scope and period." />}
  </DemoPage>
}
export function MembershipTransfers() { return <TransferRecords district={false} /> }
export function TransferTracker() { return <TransferRecords district /> }
