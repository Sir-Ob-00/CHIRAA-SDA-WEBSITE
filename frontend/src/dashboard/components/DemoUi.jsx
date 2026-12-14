import { ActionButton } from './ActionControls'
import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { demoButton, demoControl } from '../demo/demoUiUtils'
import { useDemo } from '../demo/demoStore'
import { isDepartmentRole, isDistrictScope, isLocalRole } from '../demo/roleConfig'


export function DemoPage({ title, description, actions, children }) {
  return <section aria-label={title} className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
    {(description || actions) && <div className="flex flex-wrap items-start justify-between gap-4">{description && <p className="max-w-2xl text-sm text-slate-500">{description}</p>}{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>}
    {children}
  </section>
}
export function DemoField({ label, children }) { return <label className="block space-y-2 text-sm font-medium text-slate-700"><span>{label}</span>{children}</label> }
export function DemoNotice({ message, error }) { return message ? <p role={error ? 'alert' : 'status'} className={`rounded-lg p-4 text-sm ${error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`}>{message}</p> : null }
export function DemoStatus({ value }) {
  const colors = { 'Correction requested': 'bg-amber-50 text-amber-800', Resubmitted: 'bg-blue-50 text-blue-800', Received: 'bg-emerald-50 text-emerald-800', Recorded: 'bg-slate-100 text-slate-700', 'In progress': 'bg-blue-50 text-blue-700', Withdrawn: 'bg-slate-100 text-slate-700', Suspended: 'bg-amber-50 text-amber-800', Revoked: 'bg-red-50 text-red-700', Draft: 'bg-slate-100 text-slate-700', Planned: 'bg-blue-50 text-blue-700', Submitted: 'bg-amber-50 text-amber-800', Approved: 'bg-emerald-50 text-emerald-800', Completed: 'bg-emerald-50 text-emerald-800', Returned: 'bg-red-50 text-red-700', Active: 'bg-emerald-50 text-emerald-800', Inactive: 'bg-slate-100 text-slate-700' }
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colors[value] || colors.Draft}`}>{value}</span>
}
const statCardColors = [
  'border-blue-700 bg-blue-700',
  'border-emerald-700 bg-emerald-700',
  'border-violet-700 bg-violet-700',
  'border-amber-800 bg-amber-800',
]

export function DemoStats({ items }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {items.map(([label, value, to], index) => {
      const className = `block min-w-0 rounded-xl border p-5 text-white shadow-sm ${statCardColors[index % statCardColors.length]}`
      const content = <><p className="text-sm font-medium">{label}</p><p className="mt-3 break-words text-3xl font-bold tracking-tight">{value}</p></>
      return to
        ? <Link key={label} to={to} className={`${className} transition-[filter,box-shadow] hover:brightness-110 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600`}>{content}</Link>
        : <div key={label} className={className}>{content}</div>
    })}
  </div>
}
export function DemoEmpty({ text = 'No records match this scope.' }) { return <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{text}</p> }
export function DemoTable({ headings, children }) { return <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full whitespace-nowrap text-left text-sm"><thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{headings.map(heading => <th key={heading} className="px-5 py-4 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{children}</tbody></table></div> }
export function DemoDialog({ title, onClose, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close() }, [])
  return <dialog ref={ref} aria-labelledby={id} onCancel={() => onClose()} className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border-0 bg-white p-0 shadow-2xl backdrop:bg-slate-950/40"><header className="flex items-center justify-between gap-4 border-b border-slate-200 p-5"><h2 id={id} className="text-xl font-bold text-slate-900">{title}</h2><ActionButton type="button" onClick={() => onClose()} aria-label="Close dialog" className="rounded-lg p-2 hover:bg-slate-100"><X size={20} /></ActionButton></header><div className="p-6">{children}</div></dialog>
}
export function DemoScopeFields({ value, onChange, locked = false, department = true }) {
  const state = useDemo()
  const { session } = state
  return <div className="grid gap-4 sm:grid-cols-2"><DemoField label="Congregation"><select className={demoControl} value={value.churchId} disabled={locked || isLocalRole(session.role) || value.churchId === 'district'} onChange={event => onChange({ ...value, churchId: event.target.value })}>{(value.churchId === 'district' ? [{ id: 'district', name: 'District-wide' }] : state.congregations).map(church => <option key={church.id} value={church.id}>{church.name}</option>)}</select></DemoField>{department && <DemoField label="Department"><select className={demoControl} value={value.departmentId} disabled={locked || isDepartmentRole(session.role)} onChange={event => onChange({ ...value, departmentId: event.target.value })}>{state.departments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></DemoField>}</div>
}
export function DemoFilters({ filters, setFilters, statusOptions = [], department = true }) {
  const state = useDemo()
  const { session } = state
  return <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4"><input aria-label="Search records" className={`${demoControl} sm:max-w-xs`} placeholder="Search records…" value={filters.search} onChange={event => setFilters({ ...filters, search: event.target.value })} />{isDistrictScope(session.role) && <select aria-label="Filter congregation" className={`${demoControl} sm:max-w-48`} value={filters.church} onChange={event => setFilters({ ...filters, church: event.target.value })}><option value="">All congregations</option>{state.congregations.map(church => <option key={church.id} value={church.id}>{church.name}</option>)}</select>}{department && !isDepartmentRole(session.role) && <select aria-label="Filter department" className={`${demoControl} sm:max-w-52`} value={filters.department} onChange={event => setFilters({ ...filters, department: event.target.value })}><option value="">All departments</option>{state.departments.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}{statusOptions.length > 0 && <select aria-label="Filter status" className={`${demoControl} sm:max-w-44`} value={filters.status} onChange={event => setFilters({ ...filters, status: event.target.value })}><option value="">All statuses</option>{statusOptions.map(status => <option key={status}>{status}</option>)}</select>}</div>
}

export function DemoRestricted() { return <DemoPage title="Access restricted" description="Your current assignment does not include access to this page."><Link to="/cdsdac/dashboard" className={demoButton}>Return to overview</Link></DemoPage> }
