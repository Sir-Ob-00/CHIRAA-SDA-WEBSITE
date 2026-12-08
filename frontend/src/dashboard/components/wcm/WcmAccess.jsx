import { Link, useLocation } from 'react-router-dom'
import { contentAccess } from '../../demo/contentAssignments'
import { useDemo } from '../../demo/demoStore'
import { activeAssignment } from '../../demo/demoData'
import { DemoRestricted } from '../DemoUi'

export default function WcmAccess({ children }) {
  const state = useDemo()
  const access = contentAccess(state)
  const { pathname } = useLocation()
  if (!access) return <DemoRestricted />
  if (access.editable) return <div key={activeAssignment(state.session, state).officer.id}>{children}</div>
  if (pathname === '/cdsdac/wcm/pages/new') return <div className="space-y-4 p-8"><p>Local contributor preview does not create pages. The existing WCM has no contributor draft submission workflow.</p><Link className="text-indigo-600" to="/cdsdac/wcm/pages">View Site Pages</Link></div>
  return <div key={activeAssignment(state.session, state).officer.id}><aside className="m-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900"><strong>Local contributor - read-only preview.</strong> This additional content assignment belongs to the sample officer. WCM saves directly to the public website in this browser; contributor draft submission and review are not available.</aside><fieldset disabled className="m-0 min-w-0 border-0 p-0">{children}</fieldset></div>
}
