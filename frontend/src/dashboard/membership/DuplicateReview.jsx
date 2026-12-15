import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { ActionButton } from '../components/ActionControls'
import { demoSecondary } from '../demo/demoUiUtils'
import { memberDate } from './memberModel'

export default function DuplicateReview({candidates,onContinue,onUpdate}) {
  if(!candidates?.length)return null
  return <section aria-label="Possible duplicate members" className="space-y-4 rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="flex items-center gap-2 font-bold text-amber-900"><AlertTriangle size={18}/>Possible matching members</h2><p className="text-sm text-amber-900">Similar names do not prove these are the same person. Compare the records before deciding. Nothing has been overwritten.</p>
    {candidates.map(candidate=><article key={candidate.id} className="space-y-3 rounded-xl border border-amber-200 bg-white p-4"><div><h3 className="font-bold text-slate-900">{candidate.name}</h3><p className="mt-1 text-xs text-slate-500">{candidate.membershipId} · {candidate.churchName}</p></div><p className="text-xs font-semibold text-amber-800">Matching fields: {candidate.matchingFields.join(', ')}</p><dl className="grid gap-3 text-xs sm:grid-cols-3">{[['Date of birth',memberDate(candidate.dateOfBirth)],['Email',candidate.email || 'Not recorded'],['Phone',candidate.phone || 'Not recorded']].map(([label,value])=><div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 break-words text-slate-800">{value}</dd></div>)}</dl>
      {candidate.differences&&<div className="space-y-2 rounded-lg bg-slate-50 p-3">{Object.entries(candidate.differences).filter(([key])=>key!=='congregation').map(([key,data])=><p key={key} className="break-words text-xs text-slate-600"><strong className="capitalize">{key}:</strong> existing: {data.existing || 'Not set'} · entered: {data.entered || 'Not set'}</p>)}</div>}
      <div className="flex flex-wrap items-center gap-3"><Link to={`/cdsdac/members/${candidate.id}`} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-indigo-600">View existing member</Link><ActionButton type="button" className={`${demoSecondary} text-xs`} onClick={()=>onUpdate(candidate)}>Review update to existing member</ActionButton></div>
    </article>)}
    <ActionButton type="button" className="rounded-lg bg-amber-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-900" onClick={onContinue}>These are different people — continue as new</ActionButton>
  </section>
}
