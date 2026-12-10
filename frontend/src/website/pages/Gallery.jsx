import GalleryHero from './Gallery/GalleryHero'
import PhotoViewer from './Gallery/PhotoViewer'
import PhotoCard from './Gallery/PhotoCard'
import { useState } from 'react'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import { EmptyResults, searchStyle } from '../components/PublicPage'
export default function Gallery() {
  const content = useWebsiteContent().gallery
  const [search, setSearch] = useState('')
  const [viewing, setViewing] = useState(null)
  const rows = content.sections.filter(row => row.image && `${row.title} ${row.description}`.toLowerCase().includes(search.trim().toLowerCase()))
  return <div className="bg-church-beige-light"><GalleryHero content={content} /><div id="gallery-photos" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-14 sm:px-8"><div className="mb-9 flex flex-wrap items-end justify-between gap-5"><p role="status" className="order-2 text-sm text-slate-500">{rows.length} photographs</p><label className="block w-full space-y-2 text-sm font-medium text-church-blue sm:max-w-sm">Search photographs<input type="search" className={searchStyle} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search moments and captions" /></label></div>{rows.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{rows.map((row, index) => <PhotoCard key={index} row={row} onView={() => setViewing(index)} />)}</div> : <EmptyResults />}</div>{viewing !== null && rows[viewing] && <PhotoViewer rows={rows} start={viewing} onClose={() => setViewing(null)} />}</div>
}
