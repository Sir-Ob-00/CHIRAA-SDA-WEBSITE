import { PasswordChange } from '../components/PasswordSecurity'
import { ActionButton, ActionForm } from '../components/ActionControls'
import { contentAccess } from '../demo/contentAssignments'
import { isClerkRole, quarterForPeriod, quarterLabel } from '../demo/clerkModel'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { activeAssignment, notificationsFor } from '../demo/demoData'
import { dispatchDemo, useDemo } from '../demo/demoStore'
import { DemoField, DemoNotice, DemoPage, DemoTable } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../demo/demoUiUtils'

export function ReportingPeriods() {
  const state = useDemo()
  const { session } = state
  const [error, setError] = useState('')
  return <DemoPage title="Reporting periods" description="Reporting periods configured for your organization. Selecting a period changes your account context."><DemoNotice message={error} error /><DemoTable headings={['Period', 'Dates', 'Status', 'Context']}>{state.reportingPeriods.map(period => <tr key={period.id}><td className="px-5 py-4 font-semibold">{period.label}</td><td className="px-5 py-4">{period.startsOn} – {period.endsOn}</td><td className="px-5 py-4">{period.status}</td><td className="px-5 py-4">{session.periodId === period.id ? <span className="font-semibold text-indigo-600">Active period</span> : <ActionButton className="font-semibold text-indigo-600" onClick={async () => { const saved = await dispatchDemo({ type: 'session', value: { periodId: period.id } }); setError(saved ? '' : 'Unable to change reporting period.') }}>Use this period</ActionButton>}</td></tr>)}</DemoTable></DemoPage>
}
export function Profile() {
  const state = useDemo()
  const assignment = activeAssignment(state.session, state)
  const name = assignment.officer.name
  const [draft, setDraft] = useState(name)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  return <DemoPage title="My profile" description="Manage the profile associated with your account."><div className="grid gap-6 lg:grid-cols-2"><ActionForm className="space-y-5 rounded-xl border border-slate-200 bg-white p-6" onSubmit={async event => { event.preventDefault(); const saved = await dispatchDemo({ type: 'profile', value: { name: draft } }); setError(!saved); setMessage(saved ? 'Profile updated.' : 'Unable to update your profile.') }}><h2 className="text-lg font-bold">Account profile</h2><DemoNotice message={message} error={error} /><DemoField label="Name"><input required className={demoControl} value={draft} onChange={event => setDraft(event.target.value)} /></DemoField><DemoField label="Email"><input readOnly className={demoControl} value={assignment.officer.email} /></DemoField><p className="text-xs text-slate-500">For email or account status changes, contact a system administrator.</p><p className="text-xs text-slate-500">Support: {state.settings.supportEmail || 'Contact your administrator'}</p><ActionButton disabled={!assignment.assignment} className={`${demoButton} disabled:opacity-40`}>Save profile</ActionButton></ActionForm><section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">Active assignment</h2><dl className="space-y-4 text-sm">{[['Role', assignment.role.name], ['Scope', assignment.scope], ['Reporting period', isClerkRole(state.session.role) ? quarterLabel(quarterForPeriod(state.session.periodId)) : assignment.period?.label || state.session.periodId], ['Account status', assignment.officer.status], ['Website content assignment', contentAccess(state)?.label || 'None']].map(([label, value]) => <div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 break-words font-semibold">{value}</dd></div>)}</dl></section><PasswordChange/></div></DemoPage>
}
export function Notifications() {
  const state = useDemo()
  const notifications = notificationsFor(state)
  const [error, setError] = useState('')
  const read = item => Boolean(item.readAt)
  const mark = async id => { const saved = await dispatchDemo({ type: 'notification-read', notificationId: id, all: !id }); setError(saved ? '' : 'Unable to update notifications.') }
  return <DemoPage title="Notifications" description="Report submissions and review updates for your account. Refreshes automatically every 20 seconds." actions={<ActionButton className={demoSecondary} disabled={notifications.every(read)} onClick={() => mark()}>Mark all as read</ActionButton>}><DemoNotice message={error || state.notificationRefreshError} error />{!notifications.length&&<p role="status" className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">You are all caught up. Report submissions and review updates will appear here.</p>}<div className="space-y-4">{notifications.map(item => <article key={item.id} className={`rounded-xl border p-5 ${read(item) ? 'border-slate-200 bg-white' : 'border-indigo-200 bg-indigo-50'}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-slate-900">{item.title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-600">{item.message}</p></div><span className="text-xs text-slate-500">{read(item) ? 'Read' : 'Unread'}</span></div><div className="mt-4 flex flex-wrap gap-4 text-sm">{item.path && <Link to={item.path} className="font-semibold text-indigo-600">Open</Link>}{!read(item) && <ActionButton className="text-slate-600" onClick={() => mark(item.id)}>Mark as read</ActionButton>}</div></article>)}</div></DemoPage>
}
