import { useId } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { arrayTemplate, isUrlField } from '../../../content/contentStore'

const media = [
  '/logos/Church logo.png', '/logos/Church logo white.png', '/images/1.jpg',
  '/images/ps. kyeremeh_District_Pastor.jpg', '/images/anniversary_2.jpg',
  '/images/anniversary_3.jpg', '/images/district_games.jpg', '/images/play_grounds.jpg',
  '/images/women_ministries.jpg', '/images/women_minitries_2.jpg',
  '/images/anniversary committee.jpg', '/images/upcoming/Camp Meetig 2025 .jpg',
  '/images/upcoming/PF Homecoming 25.jpg', '/images/upcoming/PF Homecoming 25 fundraiser.jpg',
]

function labelFor(key) {
  const labels = { src: 'Image URL', alt: 'Image description', path: 'Link destination', useDailyVerse: 'Use the automatic daily Bible verse', subDropdown: 'Nested menu', dropdown: 'Submenu', sections: 'Content cards', links: 'Links', paragraph: 'Description', paragraph2: 'Additional text', text: 'Button text' }
  return labels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(\D)(\d)/g, '$1 $2').replace(/^./, s => s.toUpperCase())
}

const control = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500'
const smallButton = 'inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1.5 text-xs hover:bg-slate-100 disabled:opacity-30'

function ContentField({ name, value, schema, onChange, sectionId, depth }) {
  const id = useId()
  const label = labelFor(name)

  if (Array.isArray(value)) {
    const template = arrayTemplate(schema?.length ? schema : value)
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
                <button type="button" className={smallButton} aria-label={`Move item ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={14} /> Up</button>
                <button type="button" className={smallButton} aria-label={`Move item ${index + 1} down`} disabled={index === value.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14} /> Down</button>
                <button type="button" className={`${smallButton} text-red-700`} aria-label={`Remove item ${index + 1}`} onClick={() => onChange(value.filter((_, i) => i !== index))}><Trash2 size={14} /> Remove</button>
              </div>
              <ContentFields value={item} schema={template} sectionId={sectionId} depth={depth + 1} onChange={next => onChange(value.map((entry, i) => i === index ? next : entry))} />
            </div>
          </details>
        ))}
        <button type="button" className={smallButton} onClick={add}><Plus size={14} /> Add item</button>
        {['dropdown', 'subDropdown'].includes(name) && <button type="button" className={`${smallButton} ml-2 text-red-700`} onClick={() => onChange(undefined)}>Remove menu</button>}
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

  const image = /^(src|logo|image\d*)$/.test(name)
  const multiline = /paragraph|message|intro|description|text|note|blessing|worshipTimes/i.test(name) || String(value).length > 110
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      {multiline ? <textarea id={id} className={control} rows={3} value={value} onChange={e => onChange(e.target.value)} /> :
        <input id={id} className={control} type="text" inputMode={isUrlField(name) ? 'url' : undefined} value={value} onChange={e => onChange(e.target.value)} />}
      {image && (
        <div className="flex flex-wrap items-center gap-3">
          {value && <img src={value} alt="Selected media preview" className="h-16 w-24 rounded-lg border bg-slate-200 object-contain" />}
          <select aria-label={`Choose ${label.toLowerCase()} from library`} className={`${control} max-w-sm`} value="" onChange={e => { if (e.target.value) onChange(e.target.value) }}>
            <option value="">Choose an existing image…</option>
            {media.map(src => <option value={src} key={src}>{src.split('/').at(-1)}</option>)}
          </select>
          <p className="text-xs text-slate-500">Use a library image or paste an image URL.</p>
        </div>
      )}
    </div>
  )
}

export default function ContentFields({ value, schema = value, onChange, sectionId, depth = 0 }) {
  const menuKey = depth === 1 ? 'dropdown' : depth === 2 ? 'subDropdown' : null
  const canAddMenu = sectionId === 'navbar' && 'name' in value && 'path' in value && menuKey && !(menuKey in value)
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
      {canAddMenu && <button type="button" className={smallButton} onClick={() => onChange({ ...value, [menuKey]: [{ name: 'New link', path: '/about' }] })}><Plus size={14} /> Add submenu</button>}
    </div>
  )
}
