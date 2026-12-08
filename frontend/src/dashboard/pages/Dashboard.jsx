import { DepartmentOverview } from './DepartmentDashboard'
import { DistrictClerkOverview, LocalClerkOverview } from './clerk/ClerkOverview'
import { DistrictTreasuryOverview, LocalTreasuryOverview } from './treasury/Treasury'
import { SystemOverview } from './admin/SystemPages'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { canDemoVisit, churchName, departmentName, scopedDemo } from '../demo/demoData'
import { isDistrictScope, roleFor } from '../demo/roleConfig'
import { dispatchDemo, useDemo } from '../demo/demoStore'
import { DemoEmpty, DemoNotice, DemoPage, DemoStats, DemoStatus, DemoTable } from '../components/DemoUi'
import { demoButton, demoSecondary, money } from '../demo/demoUiUtils'

function OperationalOverview() {
  const state = useDemo()
  const scoped = scopedDemo(state)
  const role = roleFor(state.session.role)
  const [confirmReset, setConfirmReset] = useState(false)
  const [error, setError] = useState('')
  const reports = scoped.reports
  const income = scoped.finance.filter(row => row.kind === 'Income').reduce((sum, row) => sum + row.amount, 0)
  const expense = scoped.finance.filter(row => row.kind === 'Expense').reduce((sum, row) => sum + row.amount, 0)
  const isTreasury = role.financeWrite && !role.sections.includes('reports')
  const stats = isTreasury ? [['Sample income', money(income)], ['Sample expenses', money(expense)], ['Sample balance', money(income - expense)], ['Sample ledger entries', scoped.finance.length]] : [
    [isDistrictScope(role.id) ? 'Sample congregations' : 'Sample programmes', isDistrictScope(role.id) ? state.congregations.length : scoped.programmes.length],
    ['Programmes this period', scoped.programmes.length], ['Reports awaiting review', reports.filter(row => row.status === 'Submitted').length], ['Approved reports', reports.filter(row => row.status === 'Approved').length],
  ]
  return <DemoPage title="Overview" description="Your active assignment and reporting period determine this fictional dashboard preview." actions={role.id === 'system-admin' && <button className={demoSecondary} onClick={() => setConfirmReset(!confirmReset)}><RotateCcw size={16} /> Reset demo records</button>}>
    {confirmReset && <div className="flex flex-wrap items-center gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"><p>Restore fictional operational records? Website and WCM content will stay unchanged.</p><button className="font-semibold text-red-700" onClick={() => { try { dispatchDemo({ type: 'reset' }); setConfirmReset(false); setError('') } catch (cause) { setError(cause.message) } }}>Restore sample records</button><button onClick={() => setConfirmReset(false)}>Cancel</button></div>}
    <DemoNotice message={error} error /><DemoStats items={stats} />
    <div className="grid gap-5 lg:grid-cols-2"><section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">Your workspace</h2><p className="mt-2 text-sm leading-relaxed text-slate-500">{isTreasury ? 'Inspect the sample ledger for your district or congregation. Financial entries are fictional and do not move money.' : role.review ? 'Follow programmes and review reports within your assignment. Return a submission with feedback or approve it.' : 'Plan a programme, prepare a report and follow its review progress within your assignment.'}</p><div className="mt-5 flex flex-wrap gap-3">{canDemoVisit(role.id, 'reports') && <Link className={demoButton} to="/cdsdac/reports">Open reports <ArrowRight size={15} /></Link>}{canDemoVisit(role.id, 'programmes') && <Link className={demoSecondary} to="/cdsdac/programmes">Programmes</Link>}{canDemoVisit(role.id, 'finance') && <Link className={isTreasury ? demoButton : demoSecondary} to="/cdsdac/finance">Sample finance</Link>}{role.wcm && <Link className={demoSecondary} to="/cdsdac/wcm/home">Website content</Link>}</div></section><section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold">Assignment tools</h2><p className="mt-2 text-sm leading-relaxed text-slate-500">The same profile and notification screens follow your selected fictional officer. Your assignment survives refreshing this page.</p><div className="mt-5 flex flex-wrap gap-3"><Link className={demoSecondary} to="/cdsdac/profile">My profile</Link><Link className={demoSecondary} to="/cdsdac/notifications">Notifications</Link></div></section></div>
    {canDemoVisit(role.id, 'reports') && <section className="space-y-4"><h2 className="text-xl font-bold text-slate-900">Reports in this period</h2>{reports.length ? <DemoTable headings={['Programme', 'Church / department', 'Status', 'Action']}>{reports.slice().reverse().slice(0, 5).map(report => <tr key={report.id}><td className="max-w-xs whitespace-normal px-5 py-4 font-medium">{state.programmes.find(row => row.id === report.programmeId)?.title}</td><td className="px-5 py-4"><p>{churchName(report.churchId, state)}</p><p className="mt-1 text-xs text-slate-500">{departmentName(report.departmentId)}</p></td><td className="px-5 py-4"><DemoStatus value={report.status} /></td><td className="px-5 py-4"><Link className="font-medium text-indigo-600" to={`/cdsdac/reports?report=${report.id}`}>Open report</Link></td></tr>)}</DemoTable> : <DemoEmpty text="No reports in this assignment and reporting period." />}</section>}
  </DemoPage>
}

export default function Dashboard() {
  const state = useDemo()
  if (state.session.role.endsWith('department-leader')) return <DepartmentOverview />
  if (state.session.role === 'system-admin') return <SystemOverview />
  if (state.session.role === 'local-church-clerk') return <LocalClerkOverview />
  if (state.session.role === 'district-clerk') return <DistrictClerkOverview />
  if (state.session.role === 'local-treasurer') return <LocalTreasuryOverview />
  if (state.session.role === 'district-treasury') return <DistrictTreasuryOverview />
  return <OperationalOverview />
}
