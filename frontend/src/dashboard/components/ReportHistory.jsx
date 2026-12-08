import { useEffect, useState } from 'react'
import { apiData } from '../../api/client'

function historyPath(report) {
  const collection = report.quarter
    ? 'clerk-reports'
    : report.periodId
      ? 'treasury/reports'
      : 'programme-reports'
  return `/${collection}/${encodeURIComponent(report.id)}/history`
}

export default function ReportHistory({ report, renderEntry }) {
  const [entries, setEntries] = useState([])
  const [error, setError] = useState('')
  const path = historyPath(report)
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    apiData(path, { signal: controller.signal })
      .then(rows => setEntries((rows || []).map(row => ({
        ...row,
        actor: row.actorName || row.actor_name || row.actor,
        at: row.createdAt || row.created_at || row.at,
      }))))
      .catch(cause => {
        if (cause.name !== 'AbortError') setError(cause.message)
      })
    return () => controller.abort()
  }, [path])

  return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="font-bold">Report history</h2>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {entries.length
      ? <ol className="space-y-4">{entries.map((entry, index) => <li key={entry.id || `${entry.action}-${index}`} className="border-l-2 border-indigo-200 pl-4"><p className="text-sm font-semibold">{entry.action}</p><p className="mt-1 text-xs text-slate-500">{entry.actor || 'Account'} · {entry.at ? new Date(entry.at).toLocaleString('en-GB') : ''}</p>{entry.note && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{entry.note}</p>}{renderEntry?.(entry)}</li>)}</ol>
      : !error && <p className="text-sm text-slate-500">No report history is available.</p>}
  </section>
}
