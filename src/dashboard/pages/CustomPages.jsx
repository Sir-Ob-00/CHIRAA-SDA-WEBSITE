import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FilePlus, Pencil, Save, Trash2 } from 'lucide-react'
import WcmLayout from '../components/wcm/WcmLayout'
import ContentFields from '../components/wcm/ContentFields'
import { useUnsavedChanges } from '../components/wcm/useUnsavedChanges'
import { useWebsiteContent } from '../../content/useWebsiteContent'
import { deleteCustomPage, saveCustomPage } from '../../content/contentStore'
import { customPageTemplate, findPagePlacements, pageSlug, validatePagePath } from '../../content/pageSchema'

const control = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500'
const primary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700'
const secondary = 'inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50'

function PageEditor({ page, content }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(() => structuredClone(page || customPageTemplate))
  const [placements, setPlacements] = useState(() => page ? findPagePlacements(content, page) : { navbar: true, footer: false, footerColumn: Math.max(0, content.footer.columns.findIndex(column => column.title === 'Quick Links')), label: '' })
  const [saved, setSaved] = useState(() => JSON.stringify({ draft: page || customPageTemplate, placements: page ? findPagePlacements(content, page) : placements }))
  const [pathEdited, setPathEdited] = useState(!!page)
  const [labelEdited, setLabelEdited] = useState(!!page)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const dirty = JSON.stringify({ draft, placements }) !== saved
  useUnsavedChanges(dirty)
  const pathError = draft.path ? validatePagePath(draft.path, content.customPages, draft.id) : ''
  const { intro, image, imageAlt, sections } = draft

  const change = next => { setDraft(next); setError(''); setStatus('') }
  const setPlacement = next => { setPlacements(next); setError(''); setStatus('') }
  const save = event => {
    event.preventDefault()
    try {
      const savedPage = saveCustomPage(draft, placements)
      const nextPlacements = { ...placements, label: placements.label.trim() }
      setDraft(savedPage)
      setPlacements(nextPlacements)
      setSaved(JSON.stringify({ draft: savedPage, placements: nextPlacements }))
      setStatus('Page saved. The page and selected menu links are available in this browser.')
      if (!page) navigate(`/cdsdac/wcm/pages/${savedPage.id}`, { replace: true, state: { created: true } })
    } catch (cause) { setError(cause.message) }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <Link to="/cdsdac/wcm/pages" className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600"><ArrowLeft size={16} /> All custom pages</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-3xl font-bold text-slate-900">{page ? 'Edit page' : 'Add page'}</h1><p className="mt-2 text-sm text-slate-500">Build a page and choose where visitors will find it.</p></div>
        {page && <Link to={page.path} target="_blank" rel="noopener noreferrer" className={secondary}><ExternalLink size={16} /> View page</Link>}
      </div>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Demo mode: pages and menu changes are saved in this browser. Shared publishing needs a backend.</p>
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <span className={`text-sm ${dirty ? 'text-amber-700' : 'text-emerald-700'}`}>{dirty ? 'Unsaved changes' : page ? 'All changes saved' : 'New page'}</span>
        <button type="submit" disabled={!!page && !dirty} className={`${primary} disabled:opacity-40`}><Save size={16} /> {page ? 'Save page' : 'Create page'}</button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {status && <p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">{status}</p>}
      <section aria-labelledby="page-details-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 id="page-details-heading" className="text-lg font-bold text-slate-900">Page details</h2>
        <div className="space-y-2"><label htmlFor="page-title" className="text-sm font-medium text-slate-700">Page title</label>
          <input id="page-title" required className={control} value={draft.title} placeholder="Our story" onChange={event => {
            const title = event.target.value
            change({ ...draft, title, path: pathEdited ? draft.path : pageSlug(title) })
            if (!labelEdited) setPlacements({ ...placements, label: title })
          }} /></div>
        <div className="space-y-2"><label htmlFor="page-path" className="text-sm font-medium text-slate-700">Page URL</label>
          <input id="page-path" required className={control} value={draft.path} placeholder="/our-story" aria-describedby="page-path-help" aria-invalid={!!pathError} onChange={event => { setPathEdited(true); change({ ...draft, path: event.target.value }) }} />
          <p id="page-path-help" className={`text-xs ${pathError ? 'text-red-700' : 'text-slate-500'}`}>{pathError || 'Choose a unique URL. Existing public and dashboard URLs are protected.'}</p>
          {page && draft.path !== page.path && <p className="text-xs text-amber-700">Saving updates the navbar and footer links. The previous URL will no longer open this page.</p>}
        </div>
      </section>
      <section aria-labelledby="page-placement-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 id="page-placement-heading" className="text-lg font-bold text-slate-900">Menu placement</h2>
        <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" checked={placements.navbar} onChange={event => setPlacement({ ...placements, navbar: event.target.checked })} className="h-4 w-4 accent-indigo-600" /> Show in navbar</label>
        <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" checked={placements.footer} onChange={event => setPlacement({ ...placements, footer: event.target.checked })} className="h-4 w-4 accent-indigo-600" /> Show in footer</label>
        {(placements.navbar || placements.footer) && <div className="space-y-2"><label htmlFor="page-menu-label" className="text-sm font-medium text-slate-700">Menu link label</label><input id="page-menu-label" required className={control} value={placements.label} onChange={event => { setLabelEdited(true); setPlacement({ ...placements, label: event.target.value }) }} /></div>}
        {placements.footer && <div className="space-y-2"><label htmlFor="page-footer-column" className="text-sm font-medium text-slate-700">Footer column</label>
          <select id="page-footer-column" className={control} value={placements.footerColumn} onChange={event => setPlacement({ ...placements, footerColumn: Number(event.target.value) })}>
            {content.footer.columns.length ? content.footer.columns.map((column, index) => <option value={index} key={index}>{column.title}</option>) : <option value={0}>Create Quick Links column</option>}
          </select></div>}
        <p className="text-xs text-slate-500">You can choose both locations or neither. Use the Navbar and Footer editors to reorder links or arrange submenus.</p>
      </section>
      <section aria-labelledby="page-content-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 id="page-content-heading" className="text-lg font-bold text-slate-900">Page content</h2>
        <p className="text-sm text-slate-500">Add an introduction, images and as many content sections as you need.</p>
        <ContentFields value={{ intro, image, imageAlt, sections }} schema={customPageTemplate} sectionId="customPage" onChange={next => change({ ...draft, ...next })} />
      </section>
    </form>
  )
}

function PageList({ content }) {
  const [deleting, setDeleting] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-bold text-slate-900">Custom pages</h1><p className="mt-2 text-sm text-slate-500">Create website pages without code, and place them in your menus.</p></div><Link to="/cdsdac/wcm/pages/new" className={primary}><FilePlus size={18} /> Add page</Link></div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {status && <p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">{status}</p>}
      {!content.customPages.length && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center"><FilePlus className="mx-auto mb-4 text-indigo-500" size={32} /><h2 className="text-xl font-semibold">Your next page starts here</h2><p className="mt-2 text-sm text-slate-500">Add a page title, choose a URL and build its content. Navbar and footer links are optional.</p></div>}
      <div className="space-y-4">{content.customPages.map(page => {
        const placement = findPagePlacements(content, page)
        return <article key={page.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-lg font-bold text-slate-900">{page.title}</h2><p className="mt-1 text-sm text-slate-500">{page.path}</p><p className="mt-2 text-xs text-indigo-600">{[placement.navbar && 'Navbar', placement.footer && 'Footer'].filter(Boolean).join(' · ') || 'Direct link only'}</p></div>
            <div className="flex flex-wrap gap-2"><Link className={secondary} to={page.path} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> View</Link><Link className={secondary} to={`/cdsdac/wcm/pages/${page.id}`}><Pencil size={15} /> Edit</Link><button type="button" aria-label={`Delete ${page.title}`} onClick={() => { setDeleting(page.id); setError(''); setStatus('') }} className={`${secondary} text-red-700`}><Trash2 size={15} /> Delete</button></div>
          </div>
          {deleting === page.id && <div className="space-y-3 rounded-lg bg-red-50 p-4 text-sm text-red-900"><p>Delete “{page.title}” and remove its navbar and footer links?</p><div className="flex gap-4"><button type="button" className="font-semibold" onClick={() => { try { deleteCustomPage(page.id); setDeleting(''); setStatus('Page and its menu links deleted.') } catch (cause) { setError(cause.message) } }}>Delete page</button><button type="button" onClick={() => setDeleting('')}>Cancel</button></div></div>}
        </article>
      })}</div>
    </div>
  )
}

export default function CustomPages() {
  const { id } = useParams()
  const content = useWebsiteContent()
  const page = content.customPages.find(item => item.id === id)
  return (
    <WcmLayout title={id === 'new' ? 'Add page' : page?.title || 'Custom pages'}>
      {!id ? <PageList content={content} /> : id === 'new' || page ? <PageEditor key={id} page={page} content={content} /> :
        <div className="p-8"><h1 className="mb-4 text-2xl font-bold">Page not found</h1><Link to="/cdsdac/wcm/pages" className="text-indigo-600">Return to custom pages</Link></div>}
    </WcmLayout>
  )
}
