import { activeAssignment } from './demoData'

// Content permissions supplement officer roles; they do not create officer roles.
export function createContentAssignments() {
  return [
    { id: 'content-local-cedar', officerId: 'local-church-clerk:cedar:all', permission: 'local-contributor', churchId: 'cedar', status: 'Active' },
    { id: 'content-district-editor', officerId: 'district-clerk:district:all', permission: 'district-editor', churchId: null, status: 'Active' },
  ]
}
export function contentAccess(state) {
  const { officer, assignment } = activeAssignment(state.session, state)
  if (!assignment || officer?.status !== 'Active') return null
  if (state.session.role === 'system-admin') return { permission: 'district-editor', label: 'System administrator website access', editable: true }
  const grant = (state.contentAssignments || []).find(row => row.status === 'Active')
  if (!grant) return null
  if (grant.permission === 'district-editor') return { ...grant, label: 'Designated district website editor', editable: true }
  if (grant.permission === 'local-contributor' && state.congregations.some(row => row.id === assignment.churchId)) return { ...grant, label: 'Local contributor · read only', editable: false }
  return null
}
export function websiteNavigation(access) {
  return [
    ...(access ? [
      { section: 'website-pages', label: 'Site Pages', path: 'wcm/pages', icon: 'website' },
      { section: 'website-events', label: 'Announcements & Events', path: 'wcm/events', icon: 'calendar' },
      { section: 'website-gallery', label: 'Gallery', path: 'wcm/gallery', icon: 'website' },
      { section: 'wcm', label: 'WCM', path: 'wcm/home', icon: 'website' },
    ] : []),
    { section: 'website', label: 'Public website', href: '/', icon: 'external' },
  ]
}
