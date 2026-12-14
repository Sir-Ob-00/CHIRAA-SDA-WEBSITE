import { useState } from 'react'
import { roleFor } from '../demo/roleConfig'
import { churchName, departmentName } from '../demo/demoData'
import { useAuth } from '../auth/AuthContext'
import { useWorkspace } from '../workspace/WorkspaceContext'

function assignmentLabel(assignment, state) {
  const role = roleFor(assignment.role).name
  const scope = assignment.churchId
    ? churchName(assignment.churchId, state)
    : assignment.departmentId
      ? departmentName(assignment.departmentId, state)
      : state.settings.districtLabel || 'District-wide'
  return `${role} · ${scope}`
}

export default function DemoRoleSwitcher({ compact = false }) {
  const { state } = useWorkspace()
  const { account, assignment, updateContext } = useAuth()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const assignments = account?.assignments || []
  const roleLabel = assignment?.role === 'system-admin' ? 'Administrator' : roleFor(assignment?.role).name
  const onlineLabel = assignment ? `${roleLabel} Online` : 'No active assignment'
  const change = async event => {
    setSaving(true)
    setError('')
    try {
      await updateContext(event.target.value, state.session.periodId)
    } catch (cause) {
      setError(cause.message)
    } finally {
      setSaving(false)
    }
  }
  const style = compact
    ? 'w-full min-w-0 rounded-lg bg-indigo-900 px-2 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-white'
    : 'mt-1 w-full min-w-0 rounded-lg border border-indigo-500 bg-indigo-900 px-2 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white'
  return <div className={compact ? 'px-3 py-3' : 'space-y-2 px-6 py-4'}>
    <p title={onlineLabel} className={`flex items-center gap-2 text-sm font-semibold text-white ${compact ? 'justify-center' : ''}`}>
      <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${assignment ? 'sidebar-online-heartbeat bg-emerald-400' : 'bg-slate-400'}`} />
      <span className={compact ? 'sr-only' : ''}>{onlineLabel}</span>
    </p>
    {assignments.length > 1 && <>
      {!compact && <label htmlFor="active-assignment" className="text-xs font-medium text-indigo-200">Switch assignment</label>}
      <select id={compact ? undefined : 'active-assignment'} aria-label="Active assignment" disabled={saving} value={assignment?.id || ''} onChange={change} className={style}>
        {assignments.map(item => <option key={item.id} value={item.id}>{assignmentLabel(item, state)}</option>)}
      </select>
    </>}
    {error && <p role="alert" className="text-xs text-red-200">{error}</p>}
  </div>
}
