import { ActionButton, ActionForm } from '../components/ActionControls'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ChevronLeft, ExternalLink, Save } from 'lucide-react'
import WcmLayout from '../components/wcm/WcmLayout'
import { useUnsavedChanges } from '../components/wcm/useUnsavedChanges'
import ContentFields from '../components/wcm/ContentFields'
import { defaultContent, wcmSections } from '../../content/defaults'
import { normalizeContent } from '../../content/contentStore'
import { apiRequest } from '../../api/client'
import { refreshWebsiteContent } from '../../content/useWebsiteContent'

function ContentEditor({ section }) {
  const [saved, setSaved] = useState(() => structuredClone(defaultContent[section.id]))
  const [draft, setDraft] = useState(() => structuredClone(defaultContent[section.id]))
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [resetRequested, setResetRequested] = useState(false)
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft)

  useUnsavedChanges(dirty)

  useEffect(() => {
    let active = true
    apiRequest(`/wcm/sections/${section.id}`)
      .then(result => {
        if (!active) return
        const content = normalizeContent(result.data, defaultContent[section.id])
        setSaved(structuredClone(content))
        setDraft(structuredClone(content))
        setRevision(result.revision)
        setLoaded(true)
        setError('')
      })
      .catch(cause => { if (active) setError(`Content could not be loaded. ${cause.message}`) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [section.id, loadAttempt])

  const save = async event => {
    event.preventDefault()
    if (!loaded) return
    try {
      const result = await apiRequest(`/wcm/sections/${section.id}`, {
        method: 'PUT',
        body: draft,
        headers: revision ? { 'If-Match': `"rev-${revision}"` } : {},
      })
      const content = normalizeContent(result.data, defaultContent[section.id])
      setRevision(result.revision)
      setSaved(structuredClone(content))
      setDraft(structuredClone(content))
      setStatus('Changes saved and published to the public website.')
      setError('')
      try {
        await refreshWebsiteContent(true)
      } catch (cause) {
        setError(`Changes were saved, but the public preview could not be refreshed. ${cause.message}`)
      }
    } catch (cause) { setError(`Changes could not be saved. ${cause.message}`) }
  }

  return (
    <ActionForm onSubmit={save} className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <div>
        <p className="text-sm font-semibold text-indigo-600">Website Content Management</p>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div><h1 className="text-3xl font-bold text-slate-900">{section.label}</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">{section.note || 'Edit the published content, images and links for this page.'}</p></div>
          <Link to={section.path} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium"><ExternalLink size={16} /> View website</Link>
        </div>
      </div>
      <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
        Saving publishes these changes for website visitors. Newly uploaded images stay private until the content is saved.
      </div>
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <span className={`flex items-center gap-2 text-sm ${dirty ? 'text-amber-700' : 'text-emerald-700'}`}>{!dirty && <Check size={16} />}{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <div className="flex gap-3">
          <ActionButton type="button" disabled={!dirty} className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40" onClick={() => { setDraft(structuredClone(saved)); setError(''); setStatus('Changes discarded.') }}>Discard changes</ActionButton>
          <ActionButton type="submit" disabled={!dirty || loading || !loaded} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"><Save size={16} /> Save changes</ActionButton>
        </div>
      </div>
      {status && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{status}</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!loaded && !loading && <ActionButton type="button" className="text-sm font-semibold text-indigo-700 underline" onClick={() => { setError(''); setLoading(true); setLoadAttempt(value => value + 1) }}>Retry loading saved content</ActionButton>}
      {loading ? <p role="status" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">Loading saved website content…</p> : <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <ContentFields sectionId={section.id} value={draft} schema={defaultContent[section.id]} onChange={next => { setDraft(next); setStatus(''); setError('') }} />
      </div>}
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm">
        {!resetRequested ? <ActionButton type="button" className="font-medium text-slate-600 underline" onClick={() => setResetRequested(true)}>Restore this page’s default content</ActionButton> :
          <div className="flex flex-wrap items-center gap-4"><p>Replace the editor with the original default content?</p><ActionButton type="button" className="font-semibold text-red-700" onClick={() => { setDraft(structuredClone(defaultContent[section.id])); setResetRequested(false); setStatus('Defaults loaded. Save changes to apply them.'); setError('') }}>Restore defaults</ActionButton><ActionButton type="button" onClick={() => setResetRequested(false)}>Cancel</ActionButton></div>}
      </div>
    </ActionForm>
  )
}

export default function WebsiteContent() {
  const { page = 'home' } = useParams()
  const section = wcmSections.find(item => item.id === page)
  return (
    <WcmLayout title={section?.label || 'Page not found'}>
        {section ? <ContentEditor key={section.id} section={section} /> : <div className="p-8"><h1 className="mb-4 text-2xl font-bold">Content page not found</h1><Link to="/cdsdac/wcm/home" className="inline-flex items-center gap-2 text-indigo-600"><ChevronLeft size={16} /> Return to Home editor</Link></div>}
    </WcmLayout>
  )
}
