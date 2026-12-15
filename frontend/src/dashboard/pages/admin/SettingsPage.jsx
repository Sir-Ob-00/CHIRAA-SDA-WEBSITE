import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Bell, Building2, CalendarDays, Check, Globe, History, Layers, Palette, Plus, Settings2, ShieldCheck, Users } from 'lucide-react'
import { ActionButton, ActionForm } from '../../components/ActionControls'
import { DemoField, DemoNotice, DemoPage, DemoRestricted } from '../../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../../demo/demoUiUtils'
import { dispatchDemo, useDemo } from '../../demo/demoStore'
import { defaultDashboardPreferences, useDashboardPreferences } from '../../demo/dashboardPreferences'
import { useWorkspace } from '../../workspace/WorkspaceContext'

const sections = [['workspace', 'Workspace', Building2], ['reporting', 'Reporting', CalendarDays], ['people', 'People & access', ShieldCheck], ['structure', 'Church structure', Layers], ['website', 'Website', Globe], ['appearance', 'Appearance', Palette], ['activity', 'Activity', History]]

function SettingsSection({ id, title, description, icon: Icon, children }) {
  return <section id={`settings-${id}`} className="scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-start gap-3 border-b border-slate-100 p-5 sm:p-6"><span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><Icon size={20} /></span><div><h2 className="text-lg font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm leading-relaxed text-slate-500">{description}</p></div></div><div className="space-y-5 p-5 sm:p-6">{children}</div></section>
}

function ManagementLink({ to, title, description, icon: Icon, count }) {
  return <Link to={to} className="group flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"><span className="rounded-lg bg-slate-50 p-2 text-indigo-600"><Icon size={18} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-900">{title}{count !== undefined && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">{count}</span>}</span><span className="mt-1 block text-xs leading-relaxed text-slate-500">{description}</span></span><ArrowUpRight size={16} className="shrink-0 text-slate-400 group-hover:text-indigo-600" /></Link>
}

function PeriodStatus({ period }) {
  const [status, setStatus] = useState(period.status)
  return <ActionForm className="flex flex-wrap items-center gap-2" onSubmit={async event => { event.preventDefault(); await dispatchDemo({ type: 'period.update', value: { id: period.id, status } }) }}>
    <select aria-label={`Status for ${period.label}`} className={`${demoControl} w-auto py-2 text-xs`} value={status} onChange={event => setStatus(event.target.value)}><option>Open</option><option>Upcoming</option><option>Closed</option></select>
    <ActionButton type="submit" disabled={status === period.status} className={`${demoSecondary} text-xs disabled:opacity-40`}>Save status</ActionButton>
  </ActionForm>
}

export default function SettingsPage() {
  const state = useDemo()
  const { error: workspaceError } = useWorkspace()
  const [params, setParams] = useSearchParams()
  const [value, setValue] = useState(() => ({ districtLabel: state.settings.districtLabel || '', supportEmail: state.settings.supportEmail || '', showReminders: state.settings.showReminders ?? true }))
  const [preferences, savePreferences] = useDashboardPreferences()
  const [appearanceMessage, setAppearanceMessage] = useState('')
  const [appearanceError, setAppearanceError] = useState(false)
  const [month, setMonth] = useState('')
  const [periodStatus, setPeriodStatus] = useState('Upcoming')
  const [showPast, setShowPast] = useState(false)
  const currentMonth = new Date().toISOString().slice(0, 7)
  const periods = state.reportingPeriods.filter(period => showPast || period.id >= currentMonth).slice().sort((a, b) => a.id.localeCompare(b.id))
  const dirty = value.districtLabel !== (state.settings.districtLabel || '') || value.supportEmail !== (state.settings.supportEmail || '') || value.showReminders !== (state.settings.showReminders ?? true)
  const appearance = patch => {
    try { savePreferences(patch); setAppearanceError(false); setAppearanceMessage('Appearance saved in this browser.') }
    catch { setAppearanceError(true); setAppearanceMessage('Your browser could not save this preference. Please try again.') }
  }
  if (state.session.role !== 'system-admin') return <DemoRestricted />
  return <DemoPage title="Settings">
    <section className="flex items-start gap-4 rounded-2xl bg-indigo-950 p-6 text-white sm:p-8"><span className="rounded-2xl border border-white/15 bg-white/10 p-3"><Settings2 size={26} /></span><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-300">Administration</p><h2 className="mt-1 text-2xl font-bold tracking-tight">System settings</h2><p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-200">Manage your workspace, reporting calendar, people, church structure and dashboard preferences.</p></div></section>
    {params.get('saved') === 'workspace' && <DemoNotice message="Workspace settings saved." />}
    <DemoNotice error message={workspaceError} />
    <div className="grid items-start gap-6 xl:grid-cols-[13rem_minmax(0,1fr)]">
      <nav aria-label="Settings sections" className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-2 xl:sticky xl:top-6 xl:block">{sections.map(([id, label, Icon]) => <a key={id} href={`#settings-${id}`} className="flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"><Icon size={16} />{label}</a>)}</nav>
      <div className="min-w-0 space-y-6">
        <SettingsSection id="workspace" title="Workspace & reminders" description="These saved settings apply across dashboard roles." icon={Building2}>
          <ActionForm className="space-y-5" onSubmit={async event => { event.preventDefault(); if (await dispatchDemo({ type: 'settings.save', value })) setParams({ saved: 'workspace' }) }}>
            <div className="grid gap-5 sm:grid-cols-2"><DemoField label="Organization name"><input required maxLength={200} className={demoControl} value={value.districtLabel} onChange={event => setValue({ ...value, districtLabel: event.target.value })} /></DemoField><DemoField label="Support email"><input required type="email" className={demoControl} value={value.supportEmail} onChange={event => setValue({ ...value, supportEmail: event.target.value })} /></DemoField></div>
            <p className="text-xs leading-relaxed text-slate-500">The organization name appears in the dashboard sidebar. The support email appears on user profiles. Public website contact details are managed separately below.</p>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4"><input type="checkbox" checked={value.showReminders} onChange={event => setValue({ ...value, showReminders: event.target.checked })} className="mt-1 h-4 w-4 shrink-0 accent-indigo-600" /><span><span className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Bell size={15} />Reporting reminders</span><span className="mt-1 block text-xs leading-relaxed text-slate-500">Show an in-app reminder during the final seven days of the selected open reporting month.</span></span></label>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><span className="text-xs text-slate-500">{dirty ? 'You have unsaved changes' : 'Settings are up to date'}</span><ActionButton disabled={!dirty} type="submit" className={demoButton}><Check size={16} />Save workspace settings</ActionButton></div>
          </ActionForm>
        </SettingsSection>
        <SettingsSection id="reporting" title="Reporting calendar" description="Add reporting months and maintain their Open, Upcoming or Closed status." icon={CalendarDays}>
          <ActionForm className="space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4" onSubmit={async event => { event.preventDefault(); if (await dispatchDemo({ type: 'period.create', value: { id: month, status: periodStatus } })) setMonth('') }}>
            <h3 className="text-sm font-bold text-slate-800">Add reporting month</h3><div className="flex flex-wrap items-end gap-3"><label className="space-y-2 text-xs font-semibold text-slate-600"><span className="block">Month</span><input required aria-label="New reporting month" type="month" min={currentMonth} max="2100-12" className={demoControl} value={month} onChange={event => setMonth(event.target.value)} /></label><label className="space-y-2 text-xs font-semibold text-slate-600"><span className="block">Initial status</span><select aria-label="New period status" className={demoControl} value={periodStatus} onChange={event => setPeriodStatus(event.target.value)}><option>Upcoming</option><option>Open</option></select></label><ActionButton type="submit" className={demoButton}><Plus size={15} />Add reporting month</ActionButton></div><p className="text-xs leading-relaxed text-slate-500">Month dates and the corresponding quarter are configured automatically. These statuses identify reporting periods; they do not delete records.</p>
          </ActionForm>
          <div className="space-y-3">{periods.map(period => <div key={`${period.id}:${period.status}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"><div><p className="text-sm font-semibold text-slate-800">{period.label}</p><p className="mt-1 text-xs text-slate-500">{period.id === state.session.periodId ? 'Selected reporting month' : period.id}</p></div><PeriodStatus period={period} /></div>)}{!periods.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No current or upcoming reporting months are configured.</p>}</div>
          <div className="flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={showPast} onChange={event => setShowPast(event.target.checked)} className="accent-indigo-600" />Show previous reporting months</label><Link className="text-xs font-semibold text-indigo-600" to="/cdsdac/periods">View dates and change your selected period →</Link></div>
        </SettingsSection>
        <SettingsSection id="people" title="People & access" description="Manage sign-in accounts separately from responsibilities and access scopes." icon={ShieldCheck}>
          <div className="grid gap-3 sm:grid-cols-2"><ManagementLink to="/cdsdac/users" title="User accounts" description="Create accounts, edit contact details and activate or suspend sign-in access." icon={Users} count={state.officers.length} /><ManagementLink to="/cdsdac/assignments" title="Role assignments" description="Assign and revoke roles across System Wide, District and Local Church scopes." icon={ShieldCheck} count={state.assignments.filter(row => row.status === 'Active').length} /></div>
          <p className="rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-500">Website editing permissions are managed in each user’s details under Website access.</p>
        </SettingsSection>
        <SettingsSection id="structure" title="Church structure" description="Keep congregations, departments and their directory details up to date." icon={Layers}>
          <div className="grid gap-3 sm:grid-cols-2"><ManagementLink to="/cdsdac/churches" title="Congregations" description="Add or edit church names, locations, contact details and meeting times." icon={Building2} count={state.congregations.length} /><ManagementLink to="/cdsdac/departments" title="Departments" description="Add or edit department names, descriptions and card colors." icon={Layers} count={state.departments.length} /></div>
        </SettingsSection>
        <SettingsSection id="website" title="Website management" description="Manage the public website using the content editors." icon={Globe}>
          <div className="grid gap-3 sm:grid-cols-2"><ManagementLink to="/cdsdac/wcm/contact" title="Public contact details" description="Edit public contact information and location details." icon={Building2} /><ManagementLink to="/cdsdac/wcm/home" title="Home page content" description="Manage the home page, images, worship information and announcements." icon={Globe} /><ManagementLink to="/cdsdac/wcm/navbar" title="Website navigation" description="Edit menus and public navigation links." icon={Layers} /><ManagementLink to="/cdsdac/wcm/footer" title="Website footer" description="Manage footer information and links." icon={Globe} /><ManagementLink to="/cdsdac/wcm/pages" title="Custom pages" description="Create, edit and organize additional website pages." icon={Plus} /><ManagementLink to="/cdsdac/wcm/donate" title="Giving information" description="Update the giving instructions displayed on the public website." icon={Globe} /></div>
        </SettingsSection>
        <SettingsSection id="appearance" title="Dashboard appearance" description="These preferences save automatically in this browser." icon={Palette}>
          <DemoNotice message={appearanceMessage} error={appearanceError} />
          <div className="space-y-4">{[['sidebarCollapsed', 'Compact sidebar', 'Use the narrow navigation with icons.'], ['showWatermark', 'Show church logo watermark', 'Display the dark blue logo behind dashboard content.'], ['reduceMotion', 'Reduce animations', 'Turn off dashboard transitions, pulses and spinning animations.']].map(([key, title, description]) => <label key={key} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4"><input type="checkbox" checked={preferences[key]} onChange={event => appearance({ [key]: event.target.checked })} className="mt-1 h-4 w-4 accent-indigo-600" /><span><span className="block text-sm font-semibold text-slate-800">{title}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span></label>)}</div>
          <label className="block space-y-3 rounded-xl bg-slate-50 p-4"><span className="flex justify-between text-sm font-semibold text-slate-700"><span>Watermark opacity</span><output>{preferences.watermarkOpacity}%</output></span><input aria-label="Watermark opacity" type="range" min="5" max="40" step="5" value={preferences.watermarkOpacity} disabled={!preferences.showWatermark} onChange={event => appearance({ watermarkOpacity: Number(event.target.value) })} className="w-full accent-indigo-600" /></label>
          <ActionButton type="button" className={demoSecondary} onClick={() => appearance(defaultDashboardPreferences)}>Restore appearance defaults</ActionButton>
        </SettingsSection>
        <SettingsSection id="activity" title="Activity & accountability" description="Review recorded changes to settings, departments, roles and website permissions." icon={History}>
          <ManagementLink to="/cdsdac/audit" title="Audit history" description="Filter recorded activity and inspect the before-and-after details." icon={History} count={state.audit.length} />
        </SettingsSection>
      </div>
    </div>
  </DemoPage>
}
