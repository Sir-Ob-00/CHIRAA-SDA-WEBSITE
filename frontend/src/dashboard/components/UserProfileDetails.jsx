import { CalendarDays, Church, Mail, NotebookPen, ShieldCheck } from 'lucide-react'
import { DemoStatus } from './DemoUi'
import { officerName } from '../demo/adminModel'

export default function UserProfileDetails({ officer, state }) {
  const name = officerName(state, officer)
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  const congregation = state.congregations.find(row => row.id === officer.congregationId)?.name || 'Not specified'
  const created = officer.createdAt && !Number.isNaN(Date.parse(officer.createdAt)) ? new Date(officer.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Not recorded'
  const fields = [
    ['Email:', officer.email || 'Not provided', Mail],
    ['Status:', <DemoStatus key="status" value={officer.status} />, ShieldCheck],
    ['Home congregation:', congregation, Church],
    ['Account created:', created, CalendarDays],
  ]
  return <section aria-label="Personal details" className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-indigo-100 bg-linear-to-br from-indigo-50 via-slate-50 to-white p-5 sm:p-6">
      <p className="mb-5 text-[10px] font-bold uppercase tracking-widest text-indigo-600">Personal details</p>
      <div className="flex items-center gap-4"><span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-sm">{initials}</span><dl className="min-w-0"><dt className="text-xs font-medium text-slate-500">Name:</dt><dd className="mt-1 break-words text-xl font-bold tracking-tight text-slate-900">{name}</dd></dl></div>
    </div>
    <div className="space-y-6 p-5 sm:p-6">
      <dl className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">{fields.map(([label, value, Icon]) => <div key={label} className="min-w-0"><dt className="flex items-center gap-2 text-xs font-medium text-slate-500"><Icon size={15} aria-hidden="true" />{label}</dt><dd className="mt-2 break-words text-sm font-semibold text-slate-800">{value}</dd></div>)}</dl>
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4"><h3 className="flex items-center gap-2 text-xs font-semibold text-slate-600"><NotebookPen size={15} aria-hidden="true" />Notes:</h3><p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{officer.notes || 'No notes added.'}</p></div>
      {officer.status === 'Suspended' && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">This account is suspended. Activate it to restore sign-in access.</p>}
    </div>
  </section>
}
