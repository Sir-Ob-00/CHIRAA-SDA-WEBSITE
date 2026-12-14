import { useEffect } from 'react'
import { isClerkRole, quarterForPeriod } from '../demo/clerkModel'
import { dispatchDemo } from '../demo/demoStore'

export default function ReportingContext({ state, onError }) {
  const quarterly = isClerkRole(state.session.role)
  const currentMonth = new Date().toISOString().slice(0, 7)
  const currentQuarter = quarterForPeriod(currentMonth)
  const options = quarterly
    ? state.reportingQuarters.filter(quarter => quarter.id >= currentQuarter).map(quarter => ({ id: quarter.id, label: quarter.label, periodId: quarter.periodIds?.filter(id => id >= currentMonth).sort()[0] })).filter(quarter => quarter.periodId)
    : state.reportingPeriods.filter(period => period.id >= currentMonth).map(period => ({ ...period, periodId: period.id, label: `${period.label} · ${period.status}` }))
  options.sort((a, b) => a.id.localeCompare(b.id))
  const selectedId = quarterly ? quarterForPeriod(state.session.periodId) : state.session.periodId
  const selectedAvailable = options.some(option => option.id === selectedId)
  const fallbackPeriodId = options[0]?.periodId
  const pastSelection = state.session.periodId < currentMonth
  useEffect(() => {
    if (!pastSelection || !fallbackPeriodId) return
    dispatchDemo({ type: 'session', value: { periodId: fallbackPeriodId } })
      .then(saved => onError(saved ? '' : 'Unable to change reporting period.'))
      .catch(error => onError(error.message))
  }, [pastSelection, fallbackPeriodId, onError])
  return <label className="block text-[10px] font-semibold text-slate-500">{quarterly ? 'Reporting quarter' : 'Reporting period'}<select aria-label={quarterly ? 'Reporting quarter' : 'Reporting period'} disabled={!options.length} value={selectedAvailable ? selectedId : ''} onChange={event => {
    const option = options.find(item => item.id === event.target.value)
    if (!option?.periodId) { onError('No reporting month is available for that quarter.'); return }
    dispatchDemo({ type: 'session', value: { periodId: option.periodId } }).then(saved => onError(saved ? '' : 'Unable to change reporting period.'))
  }} className="mt-1 block max-w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800">{!selectedAvailable && <option value="" disabled>{options.length ? 'Select reporting period' : 'No current or upcoming periods'}</option>}{options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
}
