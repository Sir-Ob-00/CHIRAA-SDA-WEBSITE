import { Clock3, Mail, MapPin, Phone } from 'lucide-react'

export default function ContactDetails({ content }) {
  const phone = content.phone && !/[xX]/.test(content.phone) ? content.phone : ''
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.email) ? content.email : ''
  return (
    <section className="rounded-2xl border border-church-beige-dark bg-white p-7 sm:p-9"><h2 className="font-title text-3xl text-church-blue">{content.churchName}</h2><dl className="mt-8 space-y-7">{[[MapPin, 'Find us', content.address, ''], [Clock3, 'Worship with us', content.worshipTimes, ''], [Mail, 'Email us', email, email ? `mailto:${email}` : ''], [Phone, 'Call us', phone, phone ? `tel:${phone.replace(/[^+0-9]/g, '')}` : '']].filter(([, , value]) => value).map(([Icon, label, value, href]) => <div key={label} className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-church-blue"><Icon size={21} /></span><div><dt className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</dt><dd className="mt-2 whitespace-pre-line break-words leading-7 text-slate-700">{href ? <a className="text-church-blue underline underline-offset-4" href={href}>{value}</a> : value}</dd></div></div>)}</dl></section>
  )
}
