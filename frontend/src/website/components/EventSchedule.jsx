import { CalendarDays, Clock, MapPin } from 'lucide-react'

export default function EventSchedule({event,className=''}) {
  const rows=[['Date',event.date,CalendarDays],['Time',event.time,Clock],['Venue',event.venue,MapPin]].filter(([,value])=>value)
  if(!rows.length)return null
  return <dl className={`space-y-2 text-sm ${className}`}>{rows.map(([label,value,Icon])=><div key={label} className="flex items-start gap-2"><Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0"/><dt className="font-semibold">{label}:</dt><dd className="whitespace-pre-line break-words">{value}</dd></div>)}</dl>
}
