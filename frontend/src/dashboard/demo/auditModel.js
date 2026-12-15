function displayValue(value) {
  if (value === undefined || value === null || value === '') return 'Not set'
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

export function normalizeAuditEntry(entry, officers = []) {
  const before = entry.beforeValues && typeof entry.beforeValues === 'object' ? entry.beforeValues : {}
  const after = entry.afterValues && typeof entry.afterValues === 'object' ? entry.afterValues : {}
  const changes = Array.isArray(entry.changes) ? entry.changes : [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter(field => JSON.stringify(before[field]) !== JSON.stringify(after[field]))
    .map(field => ({ field, before: before[field], after: after[field] }))
  return {
    ...entry,
    at: entry.at || entry.createdAt,
    actor: entry.actor || officers.find(officer => officer.id === entry.actorId)?.name || entry.actorId || 'System',
    summary: entry.summary || entry.action || 'Activity recorded',
    changes: changes.filter(change => change && typeof change.field === 'string' && !/password|token|secret/i.test(change.field)).map(change => ({
      field: change.field.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replaceAll('_', ' '),
      before: displayValue(change.before),
      after: displayValue(change.after),
    })),
  }
}
