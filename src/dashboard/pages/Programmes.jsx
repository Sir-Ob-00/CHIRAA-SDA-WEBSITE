import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { churchName, departmentName, scopedDemo } from '../demo/demoData'
import { isDepartmentRole, roleFor } from '../demo/roleConfig'
import { dispatchDemo, useDemo } from '../demo/demoStore'
import { DemoDialog, DemoEmpty, DemoField, DemoFilters, DemoNotice, DemoPage, DemoScopeFields, DemoStatus, DemoTable } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary, filterDemo, initialFilters } from '../demo/demoUiUtils'

function ProgrammeForm({ programme, onClose }) {
  const state = useDemo()
  const [value, setValue] = useState(() => programme || { churchId: state.session.churchId, departmentId: state.session.departmentId, title: '', date: `${state.session.periodId}-12`, status: 'Planned', description: '', expectedAttendance: 0 })
  const [error, setError] = useState('')
  return <DemoDialog title={programme ? 'Edit programme' : 'Plan a programme'} onClose={onClose}><form className="space-y-5" onSubmit={event => { event.preventDefault(); try { dispatchDemo({ type: 'programme', value }); onClose(true) } catch (cause) { setError(cause.message) } }}><DemoNotice message={error} error /><DemoScopeFields value={value} onChange={setValue} locked={!!programme && state.reports.some(row => row.programmeId === programme.id)} /><DemoField label="Programme title"><input required className={demoControl} value={value.title} onChange={event => setValue({ ...value, title: event.target.value })} /></DemoField><div className="grid gap-4 sm:grid-cols-2"><DemoField label="Date"><input required type="date" className={demoControl} value={value.date} onChange={event => setValue({ ...value, date: event.target.value })} /></DemoField><DemoField label="Expected attendance"><input required type="number" min="0" step="1" className={demoControl} value={value.expectedAttendance} onChange={event => setValue({ ...value, expectedAttendance: event.target.value })} /></DemoField></div><DemoField label="Description"><textarea className={demoControl} value={value.description} onChange={event => setValue({ ...value, description: event.target.value })} /></DemoField><DemoField label="Status"><select className={demoControl} value={value.status} onChange={event => setValue({ ...value, status: event.target.value })}><option>Planned</option><option>Completed</option></select></DemoField><div className="flex justify-end gap-3"><button type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</button><button className={demoButton}>Save programme</button></div></form></DemoDialog>
}
export default function Programmes() {
  const state = useDemo()
  const [params] = useSearchParams()
  const [filters, setFilters] = useState({ ...initialFilters, department: !isDepartmentRole(state.session.role) ? params.get('department') || '' : '' })
  const [editing, setEditing] = useState(null)
  const [status, setStatus] = useState('')
  const rows = filterDemo(scopedDemo(state).programmes, filters, row => row.title + ' ' + row.description)
  return <DemoPage title="Programmes" description="Plan and update fictional activities. Reports reference these same programme records." actions={roleFor(state.session.role).programmeWrite && <button className={demoButton} onClick={() => setEditing('new')}><Plus size={16} /> Plan programme</button>}><DemoNotice message={status} /><DemoFilters filters={filters} setFilters={setFilters} statusOptions={['Planned', 'Completed']} />{rows.length ? <DemoTable headings={['Programme', 'Church / department', 'Date', 'Status', 'Action']}>{rows.map(row => <tr key={row.id}><td className="max-w-xs whitespace-normal px-5 py-4"><p className="font-semibold">{row.title}</p><p className="mt-1 text-xs text-slate-500">{row.description}</p><p className="mt-1 text-xs text-slate-500">Expected: {row.expectedAttendance}</p></td><td className="px-5 py-4"><p>{churchName(row.churchId, state)}</p><p className="mt-1 text-xs text-slate-500">{departmentName(row.departmentId)}</p></td><td className="px-5 py-4">{row.date}</td><td className="px-5 py-4"><DemoStatus value={row.status} /></td><td className="px-5 py-4">{roleFor(state.session.role).programmeWrite ? <button className="font-medium text-indigo-600" onClick={() => setEditing(row)}>Edit</button> : <span className="text-slate-400">View only</span>}</td></tr>)}</DemoTable> : <DemoEmpty text="No matching programmes. Clear filters or plan an activity." />}{editing && <ProgrammeForm programme={editing === 'new' ? null : editing} onClose={saved => { setEditing(null); if (saved) setStatus('Demo programme saved. It is available for reporting in this browser.') }} />}</DemoPage>
}
