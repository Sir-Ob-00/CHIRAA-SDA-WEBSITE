import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Activity, ArrowUpRight, CalendarDays, ChevronDown, Clock3, Filter, History, Search, ShieldCheck, UserRound } from 'lucide-react'
import { ActionButton } from '../../components/ActionControls'
import { DemoEmpty, DemoPage } from '../../components/DemoUi'
import { demoControl } from '../../demo/demoUiUtils'
import { useDemo } from '../../demo/demoStore'

function eventDate(entry) {
  const timestamp = Date.parse(entry.at)
  return Number.isNaN(timestamp) ? null : new Date(timestamp)
}

function eventTheme(action = '') {
  if (/revok|delet|suspend/i.test(action)) return 'border-amber-200 bg-amber-50 text-amber-700'
  if (/creat|grant|assigned/i.test(action)) return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  return 'border-indigo-200 bg-indigo-50 text-indigo-600'
}

function recordLink(entry) {
  if (!entry.entityId) return null
  const kind = (entry.entityType || '').toLowerCase()
  const route = { officer: 'officers', congregation: 'churches', department: 'departments' }[kind]
  return route ? `/cdsdac/${route}/${encodeURIComponent(entry.entityId)}` : null
}

export default function AuditPage() {
  const state = useDemo()
  const [params] = useSearchParams()
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const [category, setCategory] = useState('')
  const entity = params.get('entity')
  const events = state.audit.filter(entry => !entity || entry.entityId === entity)
  const rows = events.filter(entry => (!action || entry.action === action) && (!category || entry.entityType === category) && `${entry.action} ${entry.actor} ${entry.summary} ${entry.entityType || ''}`.toLowerCase().includes(search.toLowerCase()))
    .slice().sort((a, b) => (eventDate(b)?.getTime() || 0) - (eventDate(a)?.getTime() || 0))
  const categories = [...new Set(events.map(entry => entry.entityType).filter(Boolean))].sort()
  const actions = [...new Set(events.map(entry => entry.action).filter(Boolean))].sort()
  const groups = new Map()
  rows.forEach(entry => {
    const day = eventDate(entry)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) || 'Date not recorded'
    if (!groups.has(day)) groups.set(day, [])
    groups.get(day).push(entry)
  })
  const filtering = Boolean(search || action || category)
  return <DemoPage title="Audit Log">
    <section className="relative overflow-hidden rounded-2xl bg-indigo-950 p-6 text-white sm:p-8">
      <History aria-hidden="true" size={190} className="pointer-events-none absolute -right-5 -top-5 rotate-[-15deg] text-white/5" />
      <div className="relative flex items-start gap-4"><span className="rounded-2xl border border-white/15 bg-white/10 p-3"><ShieldCheck size={25} /></span><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">Administration records</p><h2 className="mt-1 text-2xl font-bold tracking-tight">Activity history</h2><p className="mt-2 max-w-xl text-sm leading-relaxed text-indigo-200">Follow who changed what, when it happened, and the details of each recorded update.</p></div></div>
      <dl className="relative mt-7 grid gap-5 border-t border-white/10 pt-5 sm:grid-cols-3">{[['Recorded events', events.length], ['Contributors', new Set(events.map(entry => entry.actor)).size], ['Record types', categories.length]].map(([label, value]) => <div key={label}><dt className="text-xs text-indigo-300">{label}</dt><dd className="mt-1 text-2xl font-bold tracking-tight">{value}</dd></div>)}</dl>
    </section>
    {entity && <Link to="/cdsdac/audit" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600">Show activity for all records<ArrowUpRight size={15} /></Link>}
    <section aria-label="Audit filters" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-sm font-bold text-slate-800"><Filter size={16} className="text-indigo-600" />Filter activity</h2>{filtering && <ActionButton type="button" onClick={() => { setSearch(''); setAction(''); setCategory('') }} className="rounded-md text-xs font-semibold text-indigo-600 hover:underline">Clear filters</ActionButton>}</div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <label className="min-w-0 space-y-2 text-xs font-semibold text-slate-600"><span className="block">Search activity</span><span className="relative block"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-slate-400" /><input aria-label="Search audit entries" className={`${demoControl} pl-9`} placeholder="Search action, person or record…" value={search} onChange={event => setSearch(event.target.value)} /></span></label>
        <label className="min-w-0 space-y-2 text-xs font-semibold text-slate-600"><span className="block">Action</span><select aria-label="Filter audit action" className={demoControl} value={action} onChange={event => setAction(event.target.value)}><option value="">All actions</option>{actions.map(label => <option key={label}>{label}</option>)}</select></label>
        <label className="min-w-0 space-y-2 text-xs font-semibold text-slate-600"><span className="block">Record type</span><select aria-label="Filter audit record type" className={demoControl} value={category} onChange={event => setCategory(event.target.value)}><option value="">All record types</option>{categories.map(label => <option key={label}>{label}</option>)}</select></label>
      </div>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-2"><p aria-live="polite" className="text-xs font-medium text-slate-500">{rows.length} {rows.length === 1 ? 'event' : 'events'}{filtering ? ' matching your filters' : ' recorded'}</p><p className="flex items-center gap-1.5 text-xs text-slate-400"><Clock3 size={13} />Newest first · All reporting periods</p></div>
    <div className="space-y-7">{[...groups].map(([day, entries]) => <section key={day} aria-label={day}>
      <h2 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><CalendarDays size={14} />{day}<span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px]">{entries.length}</span></h2>
      <ol className="ml-4 space-y-4 border-l border-slate-200 pl-6 sm:pl-8">{entries.map(entry => {
        const changes = Array.isArray(entry.changes) ? entry.changes : []
        const date = eventDate(entry)
        const link = recordLink(entry)
        return <li key={entry.id} className="relative"><span aria-hidden="true" className={`absolute -left-[2.6rem] top-5 rounded-full border p-2 ring-4 ring-slate-50 sm:-left-[3.1rem] ${eventTheme(entry.action)}`}><Activity size={15} /></span>
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words text-base font-bold text-slate-900">{entry.action}</h3><div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className={`rounded-full border px-2 py-0.5 font-medium ${eventTheme(entry.action)}`}>{entry.entityType || 'System activity'}</span><span className="flex items-center gap-1.5 text-slate-500"><UserRound size={13} />{entry.actor}</span></div></div><time dateTime={date?.toISOString()} className="text-xs font-medium tabular-nums text-slate-400">{date ? date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'Time not recorded'}</time></div>
              {entry.summary && entry.summary !== entry.action && <p className="mt-4 text-sm leading-relaxed text-slate-600">{entry.summary}</p>}
            </div>
            {changes.length > 0 ? <details className="group/changes border-t border-slate-100"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50/70 px-5 py-3 text-xs font-semibold text-indigo-600 sm:px-6"><span>View recorded changes <span className="ml-1 text-slate-400">({changes.length})</span></span><ChevronDown size={15} className="transition-transform group-open/changes:rotate-180" /></summary><dl className="space-y-4 p-5 sm:p-6">{changes.map(change => <div key={change.field}><dt className="mb-2 text-xs font-bold capitalize text-slate-700">{change.field}</dt><dd className="grid gap-2 sm:grid-cols-2"><p className="whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">Before: {change.before}</p><p className="whitespace-pre-wrap break-words rounded-lg border border-emerald-100 bg-emerald-50/60 p-3 text-xs leading-relaxed text-emerald-900">After: {change.after}</p></dd></div>)}</dl></details> : <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">No field changes recorded</p>}
            {link && <div className="border-t border-slate-100 px-5 py-3 sm:px-6"><Link to={link} className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">View record<ArrowUpRight size={14} /></Link></div>}
          </article>
        </li>
      })}</ol>
    </section>)}</div>
    {!rows.length && <DemoEmpty text={filtering ? 'No activity matches your filters. Try another search or clear the filters.' : 'No audit activity has been recorded yet.'} />}
  </DemoPage>
}
