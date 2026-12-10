import { Maximize2 } from 'lucide-react'

export default function PhotoCard({ row, onView }) {
  return (
    <figure className="overflow-hidden rounded-2xl bg-white"><button className="group relative block w-full overflow-hidden text-left focus-visible:outline-4 focus-visible:outline-church-blue" aria-label={`View photograph: ${row.title}`} onClick={onView}><img src={row.image} alt={row.imageAlt || row.title} loading="lazy" className={`w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none aspect-[4/3]`} /><span className="absolute bottom-3 right-3 rounded-full bg-white/95 p-2 text-church-blue"><Maximize2 size={18} /></span></button><figcaption className="p-5"><h2 className="font-title text-xl text-church-blue">{row.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{row.description}</p></figcaption></figure>
  )
}
