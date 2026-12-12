import { Link } from 'react-router-dom'
import { useDemo } from '../demo/demoStore'
import { churchName, departmentName, scopedDemo } from '../demo/demoData'
import { DemoEmpty, DemoPage, DemoStats, DemoTable } from '../components/DemoUi'
import { demoButton } from '../demo/demoUiUtils'

export function DepartmentAttendance() {
  const state = useDemo()
  const reports = scopedDemo(state).reports
  const district = state.session.role === 'district-department-leader'
  const rows = district ? reports.filter(row => row.churchId !== 'district' && row.status !== 'Draft') : reports
  return <DemoPage title="Department attendance" description={`${departmentName(state.session.departmentId, state)} ? ${state.session.periodId}. Actual attendance comes from programme reports; totals count visits, not unique people.`}>
    <DemoStats items={[["Reported programmes", rows.length], ["Attendance visits", rows.reduce((sum, row) => sum + row.attendance, 0)]]} />
    {district && <DemoTable headings={['Congregation', 'Reported programmes', 'Attendance visits']}>{state.congregations.map(church => { const local = rows.filter(row => row.churchId === church.id); return <tr key={church.id}><td className="px-5 py-4">{church.name}</td><td className="px-5 py-4">{local.length}</td><td className="px-5 py-4">{local.length ? local.reduce((sum, row) => sum + row.attendance, 0) : 'Not reported'}</td></tr> })}</DemoTable>}
    {rows.length ? <DemoTable headings={['Congregation', 'Programme', 'Attendance', 'Report status']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4">{churchName(row.churchId, state)}</td><td className="px-5 py-4">{state.programmes.find(item => item.id === row.programmeId)?.title}</td><td className="px-5 py-4">{row.attendance}</td><td className="px-5 py-4">{row.status}</td></tr>)}</DemoTable> : <DemoEmpty text="No attendance reported for this assignment and period." />}
  </DemoPage>
}
export function DepartmentOverview() {
  const state = useDemo()
  const scoped = scopedDemo(state)
  const district = state.session.role === 'district-department-leader'
  const reports = scoped.reports.filter(row => !district || row.churchId !== 'district' && row.status !== 'Draft')
  return <DemoPage title="Department overview" description={`${district ? 'District' : churchName(state.session.churchId, state)} ? ${departmentName(state.session.departmentId, state)} ? ${state.session.periodId}`}>
    <DemoStats items={[["Programmes", scoped.programmes.length], ["Submitted reports", reports.filter(row => row.status === 'Submitted').length], ["Changes requested", reports.filter(row => row.status === 'Returned').length], ["Approved reports", reports.filter(row => row.status === 'Approved').length]]} />
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">{departmentName(state.session.departmentId, state)} workspace</h2><p className="text-sm text-slate-600">Submit a local AY report, then switch active assignment to District Department Leader with AY selected to review the same report in Local Department Reports. Change the department to Sabbath School to see its separate inbox. Returned reports can be corrected and resubmitted by the local leader.</p><div className="flex flex-wrap gap-3"><Link className={demoButton} to="/cdsdac/reports">{district ? 'Local Department Reports' : 'Department Reports'}</Link><Link className={demoButton} to="/cdsdac/programmes">{district ? 'District Programmes' : 'Programmes'}</Link></div></section>
  </DemoPage>
}
