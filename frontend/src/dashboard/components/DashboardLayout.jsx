import { ActionButton } from './ActionControls'
import ReportingContext from './ReportingContext'
import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Bell, ChevronLeft, ChevronRight, Menu, UserRound } from 'lucide-react'
import DashboardSidebar from './DashboardSidebar'
import { activeAssignment, notificationsFor } from '../demo/demoData'
import { useDemo } from '../demo/demoStore'
import { dashboardRouteTitle } from '../demo/navigation'
import { useWorkspace } from '../workspace/WorkspaceContext'
import { CHURCH_LOGOS } from '../../config/church'
import { useDashboardPreferences } from '../demo/dashboardPreferences'
import { reportingReminder } from '../demo/reportingReminder'

export default function DashboardLayout() {
  const state = useDemo()
  const { status: workspaceStatus, error: workspaceError, refresh } = useWorkspace()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [preferences, savePreferences] = useDashboardPreferences()
  const collapsed = preferences.sidebarCollapsed
  const setCollapsed = value => { try { savePreferences({ sidebarCollapsed: value }) } catch { setError('Your browser could not save the sidebar preference.') } }
  const reminder = reportingReminder(state)
  const [error, setError] = useState('')
  const drawer = useRef(null)
  const navigationTrigger = useRef(null)
  const content = useRef(null)
  const assignment = activeAssignment(state.session, state)
  const unread = notificationsFor(state).filter(item => !item.readAt).length
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const resize = () => { if (media.matches) setMobileOpen(false) }
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  useEffect(() => {
    if (!mobileOpen) return
    const trigger = navigationTrigger.current
    const focusable = () => [...drawer.current.querySelectorAll('a[href], button, select')].filter(element => element.getClientRects().length && !element.disabled)
    focusable()[0]?.focus()
    const keydown = event => {
      if (event.key === 'Escape') { setMobileOpen(false); return }
      if (event.key !== 'Tab') return
      const elements = focusable()
      const first = elements[0], last = elements.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); trigger?.focus() }
  }, [mobileOpen])
  useEffect(() => { content.current?.scrollTo({ top: 0 }) }, [pathname])
  return <div className={`fixed inset-0 flex min-h-0 overflow-hidden bg-slate-50 font-sans ${preferences.reduceMotion ? 'dashboard-reduce-motion' : ''}`}>
    <a href="#dashboard-content" className="sr-only z-[60] rounded-lg bg-white p-3 text-indigo-700 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
    {mobileOpen && <ActionButton type="button" aria-label="Close navigation backdrop" tabIndex={-1} onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" />}
    <div ref={drawer} id="dashboard-navigation" role={mobileOpen ? 'dialog' : undefined} aria-modal={mobileOpen || undefined} aria-label={mobileOpen ? 'Dashboard navigation' : undefined} className={`${mobileOpen ? 'fixed inset-y-0 left-0 z-50 flex w-[85vw] max-w-80' : 'hidden'} min-h-0 shrink-0 lg:static lg:z-auto lg:flex ${collapsed ? 'lg:w-20' : 'lg:w-72'}`}>
      <DashboardSidebar open={!collapsed || mobileOpen} onClose={() => setMobileOpen(false)} onNavigate={() => setMobileOpen(false)} />
    </div>
    <div className="flex min-w-0 flex-1 flex-col" inert={mobileOpen}>
      <header className="shrink-0 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-3 px-4 py-4 sm:px-6">
          <ActionButton ref={navigationTrigger} type="button" aria-label="Open navigation" aria-controls="dashboard-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20} /></ActionButton>
          <ActionButton type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-controls="dashboard-navigation" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} className="hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:block">{collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}</ActionButton>
          <div className="min-w-0 flex-1"><p className="text-xs font-medium text-slate-500">{pathname.includes('/wcm') ? 'Website' : 'Church administration'} / Workspace</p><h1 className="mt-1 break-words text-lg font-bold text-slate-900 sm:text-xl">{dashboardRouteTitle(pathname)}</h1></div>
          <Link to="/cdsdac/notifications" aria-label={`Notifications, ${unread} unread`} title="Notifications" className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Bell size={20} />{unread > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-indigo-600 px-1 text-center text-[10px] text-white">{unread}</span>}</Link>
          <Link to="/cdsdac/profile" aria-label="My profile" title="My profile" className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><UserRound size={20} /></Link>
        </div>
        <section aria-label="Active assignment" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:px-6">
          <div className="min-w-0 basis-full sm:basis-0 sm:flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Active assignment</p><p className="mt-1 break-words text-sm font-semibold text-slate-900">{assignment.role.name}</p>{assignment.role.id !== 'system-admin' && <p className="mt-0.5 break-words text-xs text-slate-500">{assignment.scope}</p>}</div>
          <div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto">
            <ReportingContext state={state} onError={setError} />
          </div>
        </section>
        {reminder && <p role="status" className="flex flex-wrap items-center gap-2 border-t border-amber-100 bg-amber-50 px-6 py-3 text-xs text-amber-900"><Bell size={14} />{reminder}<Link className="font-semibold underline" to="/cdsdac/periods">View reporting periods</Link></p>}
        {error && <p role="alert" className="px-6 py-2 text-xs text-red-700">{error}</p>}
        {workspaceError && <p role="alert" className="flex items-center gap-3 px-6 py-2 text-xs text-red-700">{workspaceError}<ActionButton onClick={() => refresh().catch(() => {})} className="font-semibold underline">Retry</ActionButton></p>}
        {workspaceStatus === 'loading' && <p role="status" className="px-6 py-2 text-xs text-slate-500">Refreshing live records…</p>}
      </header>
      <div className="relative isolate flex min-h-0 flex-1 overflow-hidden">
        {preferences.showWatermark && <img src={CHURCH_LOGOS.standard} alt="" aria-hidden="true" draggable={false} style={{ opacity: preferences.watermarkOpacity / 100 }} className="pointer-events-none absolute bottom-6 left-1/2 -z-10 max-h-[75%] w-[min(65%,28rem)] -translate-x-1/2 select-none object-contain" />}
        <main ref={content} id="dashboard-content" tabIndex={-1} className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain focus:outline-none"><Outlet /></main>
      </div>
    </div>
  </div>
}
