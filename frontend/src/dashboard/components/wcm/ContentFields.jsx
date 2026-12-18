import { ActionButton } from '../ActionControls'
import staticImages from '../../../content/static-images.generated.js'
import { useEffect, useId, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { arrayTemplate, isUrlField } from '../../../content/contentStore'
import { resolveStaticImage } from '../../../content/staticImages'
import { apiData, apiUrl, uploadMedia } from '../../../api/client'

const media = Object.keys(staticImages)


function labelFor(key) {
  const labels = { src: 'Image URL', alt: 'Image description', path: 'Link destination', useDailyVerse: 'Use the automatic daily Bible verse', subDropdown: 'Nested menu', dropdown: 'Submenu', sections: 'Page sections', heroSlides: 'Hero slideshow images', gallery: 'Gallery images', leader: 'Department leader', resources: 'Resources', clubs: 'Clubs and links', localChurches: 'Local churches', churches: 'Church locations', items: 'List items', mapQuery: 'Google Maps place or plus code', links: 'Links', paragraph: 'Description', paragraph2: 'Additional text', text: 'Button text' }
  return labels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(\D)(\d)/g, '$1 $2').replace(/^./, s => s.toUpperCase())
}

const control = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500'
const smallButton = 'inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs hover:bg-slate-100 disabled:opacity-30'

function ContentField({ name, value, schema, onChange, sectionId, depth }) {
  const id = useId()
  const eventCards=sectionId==='events' && name==='sections' && depth===0
  const label = eventCards?'Event cards':sectionId==='home' && name==='giving'?'Announcement':labelFor(name)
  const [uploadProgress, setUploadProgress] = useState(null)
  const [uploadError, setUploadError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const image = /^(src|logo|image\d*)$/i.test(name)
  const assetId = image && typeof value === 'string' && value.startsWith('asset:') ? value.slice(6) : ''

  useEffect(() => {
    let active = true
    if (!assetId) {
      setPreviewUrl('')
      return () => { active = false }
    }
    apiData(`/media/assets/${assetId}/preview`)
      .then(result => { if (active) setPreviewUrl(apiUrl(result.url)) })
      .catch(error => { if (active) setUploadError(error.message) })
    return () => { active = false }
  }, [assetId])

  const upload = async event => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploadProgress(0)
    setUploadError('')
    try {
      const result = await uploadMedia(file, { onProgress: setUploadProgress })
      setPreviewUrl(result.previewUrl)
      onChange(result.deliveryReference)
    } catch (error) {
      setUploadError(error.message)
    } finally {
      setUploadProgress(null)
      event.target.value = ''
    }
  }

  if (Array.isArray(value)) {
    const template = name === 'items' ? { text: '' } : arrayTemplate(schema?.length ? schema : value)
    const add = () => {
      const item = structuredClone(template)
      delete item.dropdown
      delete item.subDropdown
      if ('title' in item) item.title = 'New item'
      if ('name' in item) item.name = 'New link'
      onChange([...value, item])
    }
    const move = (index, offset) => {
      const items = [...value]
      ;[items[index], items[index + offset]] = [items[index + offset], items[index]]
      onChange(items)
    }
    return (
      <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
        <legend className="px-1 font-semibold text-slate-800">{label} ({value.length})</legend>
        {value.length === 0 && <p className="text-sm text-slate-500">No items yet. Add an item to get started.</p>}
        {value.map((item, index) => (
          <details key={index} open={value.length === 1} className="rounded-lg border border-slate-200 bg-slate-50">
            <summary className="cursor-pointer p-3 text-sm font-medium">{index + 1}. {item.title || item.name || item.alt || `Item ${index + 1}`}</summary>
            <div className="space-y-4 border-t border-slate-200 p-4">
              <div className="flex flex-wrap justify-end gap-2">
                <ActionButton type="button" className={smallButton} aria-label={`Move item ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={14} /> Up</ActionButton>
                <ActionButton type="button" className={smallButton} aria-label={`Move item ${index + 1} down`} disabled={index === value.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14} /> Down</ActionButton>
                <ActionButton type="button" className={`${smallButton} text-red-700`} aria-label={`Remove item ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}><Trash2 size={14} /> Remove</ActionButton>
              </div>
              <ContentFields value={item} schema={template} sectionId={sectionId} depth={depth + 1} onChange={next => onChange(value.map((entry, i) => i === index ? next : entry))} />
            </div>
          </details>
        ))}
        <ActionButton type="button" className={eventCards?'inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800':smallButton} onClick={add}><Plus size={14} /> {eventCards?'Add event card':'Add item'}</ActionButton>
        {['dropdown', 'subDropdown'].includes(name) && <ActionButton type="button" className={`${smallButton} ml-2 text-red-700`} onClick={() => onChange(undefined)}>Remove menu</ActionButton>}
      </fieldset>
    )
  }

  if (value && typeof value === 'object') {
    return (
      <details open={depth === 0 && name === 'pastorWelcome'} className="rounded-xl border border-slate-200 bg-white">
        <summary className="cursor-pointer p-5 font-semibold text-slate-900">{label}</summary>
        <div className="border-t border-slate-100 p-5">
          <ContentFields value={value} schema={schema} onChange={onChange} sectionId={sectionId} depth={depth + 1} />
        </div>
      </details>
    )
  }

  if (typeof value === 'boolean') {
    return <label htmlFor={id} className="flex items-center gap-3 text-sm font-medium"><input id={id} type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} className="h-4 w-4 accent-indigo-600" />{label}</label>
  }

  const multiline = /paragraph|message|intro|description|text|note|blessing|worshipTimes/i.test(name) || String(value).length > 110
  const eventHint=sectionId==='events'?({date:'For example: 23–31 December 2026',time:'For example: 9:00 AM – 5:00 PM (Ghana time)',venue:'For example: Dormaa SHS'})[name]:undefined
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      {multiline ? <textarea id={id} className={control} rows={3} value={value} onChange={e => onChange(e.target.value)} /> :
        <input id={id} className={control} type="text" inputMode={isUrlField(name) ? 'url' : undefined} placeholder={assetId ? 'Uploaded image stored securely' : eventHint} value={assetId ? '' : value} onChange={e => onChange(e.target.value)} />}
      {image && (
        <div className="flex flex-wrap items-center gap-3">
          {(assetId ? previewUrl : value) && <img src={assetId ? previewUrl : resolveStaticImage(value)} alt="Selected media preview" className="h-16 w-24 rounded-lg border bg-slate-200 object-contain" />}
          <label className={`${smallButton} cursor-pointer`}>
            Upload image
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={upload} disabled={uploadProgress !== null} />
          </label>
          <select aria-label={`Choose ${label.toLowerCase()} from library`} className={`${control} max-w-sm`} value="" onChange={e => { if (e.target.value) onChange(e.target.value) }}>
            <option value="">Choose an existing image…</option>
            {media.map(source => {
              const src = resolveStaticImage(source)
              return <option value={src} key={source}>{source.split('/').at(-1)}</option>
            })}
          </select>
          <p className="text-xs text-slate-500">Upload JPEG, PNG, WebP, GIF or AVIF (8 MB max), choose a library image or paste an image URL.</p>
          {uploadProgress !== null && <div role="status" className="w-full text-xs text-indigo-700">Uploading image: {uploadProgress}%<progress className="ml-2 align-middle" max="100" value={uploadProgress} /></div>}
          {uploadError && <p role="alert" className="w-full text-xs text-red-700">{uploadError}</p>}
        </div>
      )}
    </div>
  )
}

export default function ContentFields({ value, schema = value, onChange, sectionId, depth = 0 }) {
  const menuKey = depth === 1 ? 'dropdown' : depth === 2 ? 'subDropdown' : null
  const canAddMenu = sectionId === 'navbar' && 'name' in value && 'path' in value && menuKey && !(menuKey in value)
  if(sectionId==='events' && depth===0) {
    const header=Object.fromEntries(Object.entries(value).filter(([name])=>!['sections','includeHeaderAsCard'].includes(name)))
    const headerSchema=Object.fromEntries(Object.entries(schema).filter(([name])=>!['sections','includeHeaderAsCard'].includes(name)))
    return <div className="space-y-8">
      <section aria-labelledby="events-header-heading" className="overflow-hidden rounded-xl border border-blue-200">
        <div className="space-y-2 border-b border-blue-200 bg-blue-50 p-5"><h2 id="events-header-heading" className="text-lg font-bold tracking-wide text-blue-950">HEADER</h2><p className="text-sm text-blue-900">The banner at the top of the Events page. Set its heading, introduction and background image here.</p></div>
        <div className="space-y-5 p-5"><ContentFields value={header} schema={headerSchema} sectionId={sectionId} depth={1} onChange={next=>onChange({...value,...next})}/><label className="flex cursor-pointer items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4"><input type="checkbox" checked={!!value.includeHeaderAsCard} onChange={event=>onChange({...value,includeHeaderAsCard:event.target.checked})} className="mt-1 h-5 w-5 shrink-0 accent-blue-700"/><span><span className="block text-sm font-semibold text-blue-950">Include header as an event card</span><span className="mt-1 block text-xs leading-relaxed text-blue-900">Use this title, introduction and image for a card too. Header edits update that card automatically when you save.</span></span></label></div>
      </section>
      <section aria-labelledby="events-cards-heading" className="overflow-hidden rounded-xl border border-indigo-200">
        <div className="space-y-2 border-b border-indigo-200 bg-indigo-50 p-5"><h2 id="events-cards-heading" className="text-lg font-bold tracking-wide text-indigo-950">CARDS</h2><p className="text-sm text-indigo-900">Individual events listed below the header. Add one card per event. The first three cards also appear on the homepage.</p></div>
        <div className="space-y-4 p-5">{value.includeHeaderAsCard&&<p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900"><strong>{value.title || 'Header event'}</strong> is included automatically as the first card. Edit it in HEADER above. Add any other events below.</p>}<ContentField name="sections" value={value.sections || []} schema={schema.sections} sectionId={sectionId} depth={0} onChange={sections=>onChange({...value,sections})}/></div>
      </section>
    </div>
  }
  return (
    <div className="space-y-5">
      {Object.entries(value).map(([name, item]) => (
        <ContentField key={name} name={name} value={item} schema={schema?.[name]} sectionId={sectionId} depth={depth}
          onChange={next => {
            const updated = { ...value }
            if (next === undefined) delete updated[name]
            else updated[name] = next
            onChange(updated)
          }} />
      ))}
      {canAddMenu && <ActionButton type="button" className={smallButton} onClick={() => onChange({ ...value, [menuKey]: [{ name: 'New link', path: '/about' }] })}><Plus size={14} /> Add submenu</ActionButton>}
    </div>
  )
}
