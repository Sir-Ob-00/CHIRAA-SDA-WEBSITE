import { ActionButton } from './ActionControls'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Bell, CalendarDays, ChevronDown, Church, ClipboardCheck, ExternalLink, Globe, Layers, LayoutDashboard, LogOut, UserRound, Users, Wallet, X } from 'lucide-react'
import { wcmSections } from '../../content/defaults'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import ChurchLogo from '../../components/ChurchLogo'
import { CHURCH_NAME } from '../../config/church'
import DemoRoleSwitcher from './DemoRoleSwitcher'
import { navigationFor } from '../demo/navigation'
import { useDemo } from '../demo/demoStore'
import { useAuth } from '../auth/AuthContext'

const icons = { overview: LayoutDashboard, church: Church, users: Users, calendar: CalendarDays, departments: Layers, reports: ClipboardCheck, finance: Wallet, website: Globe, external: ExternalLink }
const itemStyle = active => `flex min-w-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-white ${active ? 'bg-indigo-600 font-semibold text-white' : 'text-indigo-100'}`

export default function DashboardSidebar({ open = true, onNavigate, onClose }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { customPages } = useWebsiteContent()
  const state = useDemo()
  const { session } = state
  const [expanded, setExpanded] = useState(false)
  const [collapsedWcmPath, setCollapsedWcmPath] = useState('')
  const isWcm = pathname.startsWith('/cdsdac/wcm')
  const wcmOpen = isWcm ? collapsedWcmPath !== pathname : expanded
  const groups = navigationFor(session.role, state)
  const handleNavigate = event => { if (!event.defaultPrevented) onNavigate?.() }
  return <aside className="sidebar flex h-full min-h-0 w-full flex-col bg-indigo-800 text-white" aria-label="Dashboard sidebar">
    <div className="flex shrink-0 items-center gap-3 border-b border-indigo-700 p-4"><ChurchLogo variant="white" className="h-10 w-10 shrink-0 object-contain" />{open && <span className="min-w-0 flex-1 text-sm font-bold leading-snug">{state.settings.districtLabel || CHURCH_NAME}</span>}<ActionButton type="button" aria-label="Close navigation" onClick={onClose} className="rounded-lg p-1 hover:bg-indigo-700 lg:hidden"><X size={20} /></ActionButton></div>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <DemoRoleSwitcher compact={!open} />
      <nav aria-label="Dashboard" className="space-y-5 p-3">
        {groups.map(group => <section key={group.label} aria-label={group.label}>
          {open && <h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-indigo-200">{group.label}</h2>}
          <div className="space-y-1">{group.items.map(item => {
            const Icon = icons[item.icon]
            if (item.section === 'wcm') return <div key="wcm"><ActionButton type="button" title="Website Content Management" aria-label="WCM" aria-expanded={wcmOpen && open} aria-controls="wcm-navigation" onClick={() => { if (!open) { navigate('/cdsdac/wcm/home'); return } if (isWcm) setCollapsedWcmPath(wcmOpen ? pathname : ''); else setExpanded(!expanded) }} className={`${itemStyle(isWcm)} w-full text-left`}><Globe size={18} className="shrink-0" />{open && <><span className="flex-1">WCM</span><ChevronDown size={16} className={wcmOpen ? 'rotate-180' : ''} /></>}</ActionButton>
              {wcmOpen && open && <div id="wcm-navigation" className="ml-4 mt-2 space-y-1 border-l border-indigo-500 pl-2">
                <NavLink onClick={handleNavigate} end to="/cdsdac/wcm/pages" className={({ isActive }) => itemStyle(isActive)}>Custom pages</NavLink>
                <NavLink onClick={handleNavigate} to="/cdsdac/wcm/pages/new" className={({ isActive }) => itemStyle(isActive)}>+ Add page</NavLink>
                {wcmSections.map(section => <NavLink onClick={handleNavigate} key={section.id} to={`/cdsdac/wcm/${section.id}`} className={({ isActive }) => `${itemStyle(isActive)} ${section.department ? 'ml-2' : ''}`}>{section.label}</NavLink>)}
                {customPages.map(page => <NavLink onClick={handleNavigate} key={page.id} to={`/cdsdac/wcm/pages/${page.id}`} className={({ isActive }) => `${itemStyle(isActive)} break-words`}>{page.title}</NavLink>)}
              </div>}
              {!open && <NavLink onClick={handleNavigate} to="/cdsdac/wcm/home" className="sr-only focus:not-sr-only">Open WCM</NavLink>}
            </div>
            return <NavLink onClick={handleNavigate} key={item.section} end={item.section === 'dashboard'} to={item.href || `/cdsdac/${item.path}`} title={item.label} aria-label={item.label} className={({ isActive }) => itemStyle(isActive || (item.section === 'programmes' && pathname === '/cdsdac/events') || (item.section === 'ministries' && (pathname === '/cdsdac/departments' || pathname.startsWith('/cdsdac/departments/') || pathname === '/cdsdac/ministries')) || (item.section === 'users' && (pathname === '/cdsdac/officers' || pathname.startsWith('/cdsdac/officers/'))))}><Icon size={18} className="shrink-0" />{open && <span>{item.label}</span>}</NavLink>
          })}</div>
        </section>)}
      </nav>
    </div>
    <nav aria-label="Account" className="shrink-0 space-y-1 border-t border-indigo-700 p-3">
      <NavLink onClick={handleNavigate} to="/cdsdac/profile" title="My profile" aria-label="My profile" className={({ isActive }) => itemStyle(isActive)}><UserRound size={18} />{open && <span>My profile</span>}</NavLink>
      <NavLink onClick={handleNavigate} to="/cdsdac/notifications" title="Notifications" aria-label="Notifications" className={({ isActive }) => itemStyle(isActive)}><Bell size={18} />{open && <span>Notifications</span>}</NavLink>
      <ActionButton type="button" onClick={async () => { try { await logout(); navigate('/cdsdac/login', { replace: true }) } catch (cause) { window.alert(cause.message) } }} title="Sign out" aria-label="Sign out" className={`${itemStyle(false)} w-full text-left`}><LogOut size={18} />{open && <span>Sign out</span>}</ActionButton>
    </nav>
  </aside>
}
