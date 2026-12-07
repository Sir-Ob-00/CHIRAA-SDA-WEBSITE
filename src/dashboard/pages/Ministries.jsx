import { CongregationDirectory } from './admin/Congregations'
import { DepartmentDirectory } from './admin/SystemPages'
import { Link } from 'react-router-dom'
import { demoDepartments, scopedDemo } from '../demo/demoData'
import { canDemoVisit } from '../demo/demoData'
import { isDepartmentRole } from '../demo/roleConfig'
import { useDemo } from '../demo/demoStore'
import { DemoPage } from '../components/DemoUi'
import { demoSecondary } from '../demo/demoUiUtils'

function OperationalChurches() {
  const state = useDemo()
  return <DemoPage title="Demo churches" description="Fictional congregations used consistently across every role preview."><div className="grid gap-5 lg:grid-cols-3">{state.congregations.map(church => <section key={church.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><div><h2 className="text-xl font-bold">{church.name}</h2><p className="mt-1 text-sm text-slate-500">{church.location} · fictional</p></div><dl className="space-y-2 text-sm">{[['Sample members', state.members.filter(row => row.churchId === church.id).length], ['Programmes', state.programmes.filter(row => row.churchId === church.id).length], ['Submitted reports', state.reports.filter(row => row.churchId === church.id && row.status === 'Submitted').length]].map(([label, count]) => <div key={label} className="flex justify-between"><dt className="text-slate-500">{label}</dt><dd className="font-semibold">{count}</dd></div>)}</dl><Link className={demoSecondary} to={`/cdsdac/${canDemoVisit(state.session.role, 'reports') ? 'reports' : 'finance'}?church=${church.id}`}>View church records</Link></section>)}</div></DemoPage>
}
function OperationalDepartments() {
  const state = useDemo()
  const scoped = scopedDemo(state)
  const departments = isDepartmentRole(state.session.role) ? demoDepartments.filter(row => row.id === state.session.departmentId) : demoDepartments
  return <DemoPage title="Departments" description="Programme and reporting activity for the departments in your demo scope."><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{departments.map(department => <section key={department.id} className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">{department.name}</h2><div className="my-5 grid grid-cols-2 gap-4 text-sm"><div><p className="text-slate-500">Programmes</p><p className="mt-2 text-2xl font-semibold">{scoped.programmes.filter(row => row.departmentId === department.id).length}</p></div><div><p className="text-slate-500">Reports</p><p className="mt-2 text-2xl font-semibold">{scoped.reports.filter(row => row.departmentId === department.id).length}</p></div></div><Link className={demoSecondary} to={`/cdsdac/programmes?department=${department.id}`}>View programmes</Link></section>)}</div></DemoPage>
}

export function Churches() {
  const state = useDemo()
  return state.session.role === 'system-admin' ? <CongregationDirectory /> : <OperationalChurches />
}
export default function Ministries() {
  const state = useDemo()
  return state.session.role === 'system-admin' ? <DepartmentDirectory /> : <OperationalDepartments />
}
