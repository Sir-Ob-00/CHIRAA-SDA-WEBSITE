import EventSchedule from './EventSchedule'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronRight } from 'lucide-react'

export function ContentLink({ to, children, className = '' }) {
  return /^(https?:|mailto:|tel:)/i.test(to) ? <a href={to} className={className}>{children}</a> : <Link to={to} className={className}>{children}</Link>
}
export function PageHero({ content, eyebrow, showBreadcrumb = true }) {
  return <header className="relative overflow-hidden bg-church-blue text-white"><div className={`mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:py-24 ${content.image ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}><div className="relative z-10">{showBreadcrumb && (<nav aria-label="Breadcrumb" className="mb-10 flex items-center gap-2 text-sm text-blue-100"><Link to="/" className="hover:underline">Home</Link><ChevronRight size={14} /><span>{eyebrow}</span></nav>)}<p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-church-gold">{eyebrow}</p><h1 className="max-w-2xl font-title text-4xl leading-tight sm:text-5xl lg:text-6xl">{content.title}</h1><p className="mt-6 max-w-xl whitespace-pre-line text-base leading-relaxed text-blue-50 sm:text-lg">{content.intro}</p></div>{content.image && <div className="relative"><div className="absolute -bottom-3 -right-3 h-full w-full rounded-2xl border border-church-gold/60" /><img src={content.image} alt={content.imageAlt || ''} className="relative aspect-[4/3] w-full rounded-2xl object-cover" fetchPriority="high" /></div>}</div></header>
}
export function SectionLink({ section }) {
  return section.linkLabel && section.linkUrl ? <ContentLink to={section.linkUrl} className="mt-6 inline-flex items-center gap-2 font-semibold text-church-blue underline-offset-4 hover:underline">{section.linkLabel}<ArrowUpRight size={17} aria-hidden="true" /></ContentLink> : null
}
export function PageCard({ section, index, media = false, logo = false }) {
  return <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-church-beige-dark bg-white">{section.image && <img src={section.image} alt={section.imageAlt || ''} loading="lazy" className={`aspect-[16/10] w-full ${logo ? 'object-contain p-8' : 'object-cover'}`} />}<div className="flex flex-1 flex-col p-6 sm:p-8"><span className="mb-4 text-xs font-semibold tracking-widest text-church-blue/60">{String(index + 1).padStart(2, '0')}</span><h2 className="font-title text-2xl text-church-blue">{section.title}</h2><EventSchedule event={section} className="mt-4 text-slate-600"/><p className="mt-4 flex-1 whitespace-pre-line text-sm leading-7 text-slate-600">{section.description}</p>{media && /\.(mp3|wav|ogg|m4a)(?:[?#]|$)/i.test(section.linkUrl) && <audio controls preload="none" aria-label={section.title} className="mt-5 w-full" src={section.linkUrl}>Your browser does not support audio playback.</audio>}{media && /\.(mp4|webm)(?:[?#]|$)/i.test(section.linkUrl) && <video controls preload="metadata" aria-label={section.title} className="mt-5 w-full rounded-lg" src={section.linkUrl}>Your browser does not support video playback.</video>}<SectionLink section={section} /></div></article>
}
export function EmptyResults() { return <p role="status" className="rounded-2xl border border-dashed border-church-beige-dark p-12 text-center text-slate-600">No matching items. Try a different search or clear the search field.</p> }
export const searchStyle = 'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-church-blue'
