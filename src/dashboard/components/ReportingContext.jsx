import { clerkQuarters, isClerkRole, quarterForPeriod } from '../demo/clerkModel'
import { demoReportingPeriods } from '../demo/demoData'
import { dispatchDemo } from '../demo/demoStore'

export default function ReportingContext({ state, onError }) {
  const quarterly = isClerkRole(state.session.role)
  const options = quarterly ? clerkQuarters.map(quarter => ({ id: quarter.id, label: quarter.label, periodId: quarter.periodId })) : demoReportingPeriods.map(period => ({ ...period, periodId: period.id, label: `${period.label} · ${period.status}` }))
  return <label className="block text-[10px] font-semibold text-slate-500">{quarterly ? 'Reporting quarter' : 'Reporting period'}<select aria-label={quarterly ? 'Reporting quarter' : 'Reporting period'} value={quarterly ? quarterForPeriod(state.session.periodId) : state.session.periodId} onChange={event => {
    try { dispatchDemo({ type: 'session', value: { periodId: options.find(option => option.id === event.target.value).periodId } }); onError('') } catch (cause) { onError(cause.message) }
  }} className="mt-1 block max-w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800">{options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
}
