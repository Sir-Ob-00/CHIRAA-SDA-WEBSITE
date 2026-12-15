export function reportingReminder(state, now = new Date()) {
  if (!state.settings.showReminders) return null
  const today = now.toISOString().slice(0, 10)
  const period = state.reportingPeriods.find(row => row.id === state.session.periodId)
  if (!period || period.status !== 'Open' || !period.endsOn || period.id !== today.slice(0, 7)) return null
  const remaining = Math.ceil((Date.parse(period.endsOn.slice(0, 10)) - Date.parse(today)) / 86400000)
  if (remaining < 0 || remaining > 7) return null
  return `${period.label} ends ${remaining === 0 ? 'today' : `in ${remaining} ${remaining === 1 ? 'day' : 'days'}`}. Review your reporting records.`
}
