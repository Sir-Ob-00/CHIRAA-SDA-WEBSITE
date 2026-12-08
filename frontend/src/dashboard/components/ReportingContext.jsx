import { isClerkRole, quarterForPeriod } from '../demo/clerkModel'
import { dispatchDemo } from '../demo/demoStore'

export default function ReportingContext({ state, onError }) {
  const quarterly = isClerkRole(state.session.role)
  const options = quarterly
    ? state.reportingQuarters.map(quarter => ({ id: quarter.id, label: quarter.label, periodId: quarter.periodIds?.at(-1) }))
    : state.reportingPeriods.map(period => ({ ...period, periodId: period.id, label: `${period.label} · ${period.status}` }))
  return <label className="block text-[10px] font-semibold text-slate-500">{quarterly ? 'Reporting quarter' : 'Reporting period'}<select aria-label={quarterly ? 'Reporting quarter' : 'Reporting period'} value={quarterly ? quarterForPeriod(state.session.periodId) : state.session.periodId} onChange={event => {
    const option = options.find(item => item.id === event.target.value)
    if (!option?.periodId) { onError('No reporting month is available for that quarter.'); return }
    dispatchDemo({ type: 'session', value: { periodId: option.periodId } }).then(saved => onError(saved ? '' : 'Unable to change reporting period.'))
  }} className="mt-1 block max-w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800">{options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
}
