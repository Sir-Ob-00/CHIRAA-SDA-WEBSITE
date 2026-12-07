import { useId, useState } from 'react'
import { demoDepartments, demoRoles } from '../demo/demoData'
import { isDepartmentRole, isLocalRole } from '../demo/roleConfig'
import { dispatchDemo, useDemo } from '../demo/demoStore'

export default function DemoRoleSwitcher({ compact = false }) {
  const state = useDemo()
  const { session } = state
  const id = useId()
  const [error, setError] = useState('')
  const change = value => { try { dispatchDemo({ type: 'session', value }); setError('') } catch (cause) { setError(cause.message) } }
  const control = 'mt-1 w-full min-w-0 rounded-lg border border-indigo-400 bg-indigo-900 px-2 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white'
  return <div className={compact ? 'p-2' : 'space-y-3 border-b border-indigo-700 p-4'}>
    <div><label htmlFor={id} className={compact ? 'sr-only' : 'text-xs font-semibold text-indigo-100'}>Demo role</label>
      <select id={id} value={session.role} onChange={event => change({ role: event.target.value })} title="Demo role" className={control}>{demoRoles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select></div>
    {!compact && isLocalRole(session.role) && <div><label htmlFor={`${id}-church`} className="text-xs text-indigo-100">Sample congregation</label><select id={`${id}-church`} value={session.churchId} onChange={event => change({ churchId: event.target.value })} className={control}>{state.congregations.map(church => <option key={church.id} value={church.id}>{church.name}</option>)}</select></div>}
    {!compact && isDepartmentRole(session.role) && <div><label htmlFor={`${id}-department`} className="text-xs text-indigo-100">Assigned department</label><select id={`${id}-department`} value={session.departmentId} onChange={event => change({ departmentId: event.target.value })} className={control}>{demoDepartments.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}</select></div>}
    {!compact && <p className="text-xs leading-relaxed text-indigo-200">Frontend preview. Assignments and permissions are simulated.</p>}
    {error && <p role="alert" className="text-xs text-red-200">{error}</p>}
  </div>
}
