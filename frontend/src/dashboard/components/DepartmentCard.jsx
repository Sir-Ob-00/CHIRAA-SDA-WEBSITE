import { ArrowUpRight, Layers, Pencil } from 'lucide-react'
import { ActionButton } from './ActionControls'
import { Link } from 'react-router-dom'
import { departmentColor } from '../demo/departmentColors'

export default function DepartmentCard({ department, metrics = [], to, linkLabel = 'View department', preview = false, onEdit }) {
  const color = departmentColor(department)
  const initials = (department.name || 'Department').split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-lg hover:shadow-slate-200/60" style={{ '--department-color': color }}>
    <div className="relative overflow-hidden p-5 text-white sm:p-6" style={{ background: `linear-gradient(120deg, ${color}, ${color}dd)` }}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-44 w-44 rounded-full border-[28px] border-white/10" />
      <div className="relative flex items-center justify-between gap-3">
        <span className="flex h-12 min-w-12 items-center justify-center rounded-xl border border-white/20 bg-white/15 px-2 text-lg font-bold tracking-wide">{initials}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"><span className="h-1.5 w-1.5 rounded-full bg-white" />{department.status || 'Active'}</span>
      </div>
      <h2 className="relative mt-5 break-words text-xl font-bold tracking-tight">{department.name || 'Department name'}</h2>
      <p className="relative mt-1 break-words text-sm text-white/90">{department.fullName || 'Full department name'}</p>
    </div>
    <div className="flex flex-1 flex-col p-5 sm:p-6">
      <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-slate-500">{department.description || department.notes || 'No description added yet.'}</p>
      <div className="mt-auto grid grid-cols-2 gap-3">{metrics.map(([label, value]) => <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3"><p className="text-2xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-[11px] font-medium leading-relaxed text-slate-500">{label}</p></div>)}</div>
      <div className="mt-5 border-t border-slate-100 pt-4">{!preview && to
        ? <Link to={to} className="flex items-center justify-between gap-3 rounded-md text-sm font-semibold text-[var(--department-color)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"><span className="flex items-center gap-2"><Layers size={15} />{linkLabel}</span><ArrowUpRight size={18} className="transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" /></Link>
        : <span className="flex items-center justify-between text-sm font-semibold text-[var(--department-color)]"><span>View department</span><ArrowUpRight size={18} /></span>}</div>
      {!preview && onEdit && <ActionButton type="button" onClick={onEdit} aria-label={`Edit ${department.name}`} className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Pencil size={14} />Edit department</ActionButton>}
    </div>
  </article>
}
