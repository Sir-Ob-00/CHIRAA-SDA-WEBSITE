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
    : 'mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm text-slate-800'
  return <div className={compact ? 'px-3 py-2' : 'space-y-2'}>
    {!compact && <label htmlFor="active-assignment" className="text-xs font-semibold text-slate-600">Active assignment</label>}
    {assignments.length > 1
      ? <select id={compact ? undefined : 'active-assignment'} aria-label="Active assignment" disabled={saving} value={assignment?.id || ''} onChange={change} className={style}>
        {assignments.map(item => <option key={item.id} value={item.id}>{assignmentLabel(item, state)}</option>)}
      </select>
      : <p className={compact ? 'truncate text-xs font-medium text-indigo-100' : 'text-sm font-semibold text-slate-900'}>{assignment ? assignmentLabel(assignment, state) : 'No active assignment'}</p>}
    {error && <p role="alert" className={`text-xs ${compact ? 'text-red-200' : 'text-red-700'}`}>{error}</p>}
  </div>
}
