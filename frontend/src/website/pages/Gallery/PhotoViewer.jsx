import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

export default function PhotoViewer({ rows, start, onClose }) {
  const [index, setIndex] = useState(start)
  const ref = useRef(null)
  const row = rows[index]
  const move = delta => setIndex(value => (value + delta + rows.length) % rows.length)
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close() }, [])
  return <dialog ref={ref} aria-label="Photograph viewer" onCancel={onClose} onClose={onClose} onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1) } }} className="m-auto max-h-[95dvh] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto rounded-2xl bg-slate-950 p-0 text-white backdrop:bg-black/80"><div className="flex items-center justify-between px-5 py-3"><p className="text-sm text-slate-300">{index + 1} / {rows.length}</p><button onClick={onClose} autoFocus className="rounded-lg p-2 hover:bg-white/10" aria-label="Close photograph"><X /></button></div><img src={row.image} alt={row.imageAlt || row.title} className="max-h-[65dvh] w-full object-contain" /><div className="flex items-center justify-between gap-4 p-5"><button aria-label="Previous photograph" onClick={() => move(-1)} className="rounded-full border border-white/30 p-3"><ChevronLeft /></button><div className="text-center"><h2 className="font-title text-xl">{row.title}</h2><p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">{row.description}</p></div><button aria-label="Next photograph" onClick={() => move(1)} className="rounded-full border border-white/30 p-3"><ChevronRight /></button></div></dialog>
}
