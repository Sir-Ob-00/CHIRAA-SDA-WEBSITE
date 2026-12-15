import AssignmentScope from './AssignmentScope'
import { ArrowUpRight, Church, Mail, Pencil, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActionButton } from './ActionControls'
import { DemoStatus } from './DemoUi'
import { officerName } from '../demo/adminModel'
import { roleFor } from '../demo/roleConfig'

export default function AccountCard({ officer, state, onEdit }) {
  const name = officerName(state, officer)
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  const assignments = state.assignments.filter(row => row.officerId === officer.id && row.status === 'Active')
  const congregation = state.congregations.find(row => row.id === officer.congregationId)?.name || 'Not specified'
  return <article aria-label={`Account for ${name}`} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
    <div className="flex items-center gap-4 border-b border-indigo-100 bg-linear-to-br from-indigo-50 via-slate-50 to-white p-5 sm:p-6">
      <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm">{initials}</span>
      <dl className="min-w-0"><dt className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Name:</dt><dd className="mt-1 break-words text-lg font-bold tracking-tight text-slate-900">{name}</dd></dl>
    </div>
    <div className="flex flex-1 flex-col p-5 sm:p-6">
      <dl className="space-y-4 text-sm">
        <div><dt className="flex items-center gap-2 text-xs font-medium text-slate-500"><Mail size={14} aria-hidden="true" />Email:</dt><dd className="mt-1.5 break-all font-medium text-slate-800">{officer.email || 'Not provided'}</dd></div>
        <div className="flex flex-wrap items-center justify-between gap-3"><dt className="flex items-center gap-2 text-xs font-medium text-slate-500"><ShieldCheck size={14} aria-hidden="true" />Status:</dt><dd><DemoStatus value={officer.status} /></dd></div>
        <div><dt className="flex items-center gap-2 text-xs font-medium text-slate-500"><Church size={14} aria-hidden="true" />Home congregation:</dt><dd className="mt-1.5 break-words font-medium text-slate-800">{congregation}</dd></div>
      </dl>
      <div className="mb-5 mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3"><h3 className="text-xs font-semibold text-slate-600">Active roles</h3><span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">{assignments.length}</span></div>
        {assignments.length ? <ul className="mt-3 space-y-3">{assignments.map(row => <li key={row.id} className="border-l-2 border-indigo-200 pl-3"><p className="text-xs font-semibold text-slate-800">{roleFor(row.role).name}</p><p className="mt-1 text-xs leading-relaxed text-slate-500"><AssignmentScope assignment={row} state={state} /></p></li>)}</ul> : <p className="mt-2 text-xs text-slate-500">No role assigned yet.</p>}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <ActionButton type="button" onClick={onEdit} aria-label={`Edit account for ${name}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil size={14} />Edit account</ActionButton>
        <Link to={`/cdsdac/officers/${encodeURIComponent(officer.id)}`} className="inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-indigo-600 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600">View details<ArrowUpRight size={15} /></Link>
      </div>
    </div>
  </article>
}
