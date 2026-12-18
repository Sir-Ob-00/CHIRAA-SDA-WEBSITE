import { eventPath } from '../pages/Events/eventDetails'
import { publishedEventCards } from '../../content/eventCards'
import { useState } from 'react'
import { Search } from 'lucide-react'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import { PageHero, PageCard, EmptyResults, searchStyle } from './PublicPage'
export default function CollectionPage({ contentId, eyebrow, Hero = PageHero }) {
  const content = useWebsiteContent()[contentId]
  const [search, setSearch] = useState('')
  const rows = (contentId==='events'?publishedEventCards(content):content.sections).filter(section => `${section.title} ${section.description}`.toLowerCase().includes(search.trim().toLowerCase()))
  return <div className="bg-church-beige-light"><Hero content={content} eyebrow={eyebrow} /><div id={contentId === 'events' ? 'event-list' : 'sermon-list'} className="mx-auto max-w-7xl scroll-mt-24 px-5 py-14 sm:px-8"><div className="mb-9 flex flex-wrap items-end justify-between gap-5"><p role="status" className="order-2 text-sm text-slate-500">{rows.length} {rows.length === 1 ? 'item' : 'items'}</p><label className="block w-full space-y-2 text-sm font-medium text-church-blue sm:max-w-md"><span className="inline-flex items-center gap-2"><Search size={16} />Search {eyebrow.toLowerCase()}</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} className={searchStyle} placeholder="Search by title or description" /></label></div>{rows.length ? <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{rows.map((section, index) => <PageCard key={index} section={contentId === 'events' ? { ...section, linkUrl: eventPath(section), linkLabel: 'View event' } : section} index={index} media={contentId === 'sermons'} />)}</div> : <EmptyResults />}</div></div>
}
