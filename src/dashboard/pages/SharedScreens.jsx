import { isClerkRole, quarterForPeriod, quarterLabel } from '../demo/clerkModel'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { activeAssignment, demoReportingPeriods, notificationsFor } from '../demo/demoData'
import { dispatchDemo, useDemo } from '../demo/demoStore'
import { DemoField, DemoNotice, DemoPage, DemoTable } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../demo/demoUiUtils'

export function ReportingPeriods() {
  const { session } = useDemo()
  const [error, setError] = useState('')
  return <DemoPage title="Reporting periods" description="Shared sample periods used by programmes, reports and finance. Selecting a period changes your active assignment context."><DemoNotice message={error} error /><DemoTable headings={['Period', 'Dates', 'Sample status', 'Context']}>{demoReportingPeriods.map(period => <tr key={period.id}><td className="px-5 py-4 font-semibold">{period.label}</td><td className="px-5 py-4">{period.startsOn} – {period.endsOn}</td><td className="px-5 py-4">{period.status}</td><td className="px-5 py-4">{session.periodId === period.id ? <span className="font-semibold text-indigo-600">Active period</span> : <button className="font-semibold text-indigo-600" onClick={() => { try { dispatchDemo({ type: 'session', value: { periodId: period.id } }); setError('') } catch (cause) { setError(cause.message) } }}>Use this period</button>}</td></tr>)}</DemoTable></DemoPage>
}
export function Profile() {
  const state = useDemo()
  const assignment = activeAssignment(state.session, state)
  const name = state.profileOverrides[assignment.officer.id]?.name || assignment.officer.name
  const [draft, setDraft] = useState(name)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  return <DemoPage title="My profile" description="One profile screen shared by every role. This fictional officer follows your current assignment."><div className="grid gap-6 lg:grid-cols-2"><form className="space-y-5 rounded-xl border border-slate-200 bg-white p-6" onSubmit={event => { event.preventDefault(); try { dispatchDemo({ type: 'profile', value: { name: draft } }); setError(false); setMessage('Fictional display name saved for this sample officer.') } catch (cause) { setError(true); setMessage(cause.message) } }}><h2 className="text-lg font-bold">Sample officer profile</h2><DemoNotice message={message} error={error} /><DemoField label="Fictional display name"><input required className={demoControl} value={draft} onChange={event => setDraft(event.target.value)} /></DemoField><DemoField label="Sample email"><input readOnly className={demoControl} value={assignment.officer.email} /></DemoField><p className="text-xs text-slate-500">Use fictional information only. No identity or authentication settings are changed.</p><p className="text-xs text-slate-500">Demo support: {state.settings.supportEmail}</p><button disabled={!assignment.assignment} className={`${demoButton} disabled:opacity-40`}>Save demo profile</button></form><section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">Active assignment</h2><dl className="space-y-4 text-sm">{[['Role', assignment.role.name], ['Scope', assignment.scope], ['Reporting period', isClerkRole(state.session.role) ? quarterLabel(quarterForPeriod(state.session.periodId)) : assignment.period.label], ['Sample status', assignment.officer.status]].map(([label, value]) => <div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 break-words font-semibold">{value}</dd></div>)}</dl></section></div></DemoPage>
}
export function Notifications() {
  const state = useDemo()
  const assignment = activeAssignment(state.session, state)
  const notifications = notificationsFor(state)
  const [error, setError] = useState('')
  const read = id => state.notificationsRead.includes(`${assignment.officer.id}:${id}`)
  const mark = id => { try { dispatchDemo({ type: 'notification-read', notificationId: id, all: !id }); setError('') } catch (cause) { setError(cause.message) } }
  return <DemoPage title="Notifications" description="Sample reminders and report updates for your active assignment. No email, SMS or push notifications are sent." actions={<button className={demoSecondary} disabled={notifications.every(item => read(item.id))} onClick={() => mark()}>Mark all as read</button>}><DemoNotice message={error} error /><div className="space-y-4">{notifications.map(item => <article key={item.id} className={`rounded-xl border p-5 ${read(item.id) ? 'border-slate-200 bg-white' : 'border-indigo-200 bg-indigo-50'}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{item.title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-600">{item.message}</p></div><span className="text-xs text-slate-500">{read(item.id) ? 'Read' : 'Unread'}</span></div><div className="mt-4 flex flex-wrap gap-4 text-sm"><Link to={item.path} className="font-semibold text-indigo-600">Open</Link>{!read(item.id) && <button className="text-slate-600" onClick={() => mark(item.id)}>Mark as read</button>}</div></article>)}</div></DemoPage>
}
