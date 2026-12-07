import { defaultContent } from './defaults'
import { canonicalPagePath, customPageTemplate, findPagePlacements, updatePageLinks, validatePagePath } from './pageSchema'

export const CONTENT_STORAGE_KEY = 'chiraa.website-content.v1'
const CONTENT_EVENT = 'chiraa:content-changed'
let cachedRaw
let cachedContent = defaultContent

export function isContentUrl(value) {
  const text = value.trim()
  return !text || (!(Array.from(text).some(character => character.charCodeAt(0) < 32) || text.includes('\\')) && (
    (text.startsWith('/') && !text.startsWith('//')) ||
    /^(https?:\/\/|mailto:|tel:|#)/i.test(text)
  ))
}

// Only accept the known content shape; malformed browser data falls back safely.
export function arrayTemplate(items) {
  return items.reduce((shape, item) => {
    if (!item || typeof item !== 'object') return item
    for (const [key, value] of Object.entries(item)) {
      shape[key] = Array.isArray(value) && Array.isArray(shape[key]) ? [...shape[key], ...value] : value
    }
    return shape
  }, {})
}

function normalize(value, fallback, key = '') {
  if (Array.isArray(fallback)) {
    const template = key === 'customPages' ? customPageTemplate : arrayTemplate(fallback)
    return Array.isArray(value) ? value.map(item => normalize(item, template)) : fallback
  }
  if (fallback && typeof fallback === 'object') {
    return Object.fromEntries(Object.entries(fallback)
      .filter(([name]) => !['dropdown', 'subDropdown'].includes(name) || Array.isArray(value?.[name]))
      .map(([name, item]) => [name, normalize(value?.[name], item, name)]))
  }
  if (typeof value !== typeof fallback) return fallback
  if (typeof value === 'string' && isUrlField(key) && !isContentUrl(value)) return fallback
  return value
}

export function isUrlField(key) {
  return /^(src|path|to|logo|image\d*|link\d*|.*Url)$/i.test(key)
}

export function validateContent(value, path = []) {
  for (const [key, item] of Object.entries(value)) {
    const location = [...path, key]
    if (item && typeof item === 'object') {
      const error = validateContent(item, location)
      if (error) return error
    } else if (typeof item === 'string' && isUrlField(key) && !isContentUrl(item)) {
      return `${location.join(' › ')} needs a site path, https:// URL, mailto: address, tel: number or # anchor.`
    }
  }
  return ''
}

export function getContent() {
  if (typeof window === 'undefined') return defaultContent
  let raw
  try { raw = window.localStorage.getItem(CONTENT_STORAGE_KEY) } catch { return defaultContent }
  if (raw === cachedRaw) return cachedContent
  cachedRaw = raw
  try {
    const saved = JSON.parse(raw)
    cachedContent = saved?.version === 1 ? normalize(saved.content, defaultContent) : defaultContent
  } catch { cachedContent = defaultContent }
  return cachedContent
}

export function saveContentSection(id, value) {
  if (!Object.hasOwn(defaultContent, id) || id === 'customPages') throw new Error('Unknown content section.')
  const error = validateContent(value)
  if (error) throw new Error(error)
  const content = { ...getContent(), [id]: normalize(value, defaultContent[id]) }
  writeContent(content)
}

function writeContent(content) {
  // Save the page and its menu placements together, or report a storage failure.
  window.localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify({ version: 1, content }))
  window.dispatchEvent(new Event(CONTENT_EVENT))
}

export function saveCustomPage(value, placements) {
  const current = getContent()
  const existing = value.id ? current.customPages.find(page => page.id === value.id) : null
  if (value.id && !existing) throw new Error('This page no longer exists. Return to the page list.')
  if (!value.title.trim()) throw new Error('Enter a page title.')
  const error = validatePagePath(value.path, current.customPages, value.id) || validateContent(value)
  if (error) throw new Error(error)
  if ((placements.navbar || placements.footer) && !placements.label.trim()) throw new Error('Enter a menu link label.')
  if (placements.footer && current.footer.columns.length && !current.footer.columns[placements.footerColumn]) {
    throw new Error('Choose an existing footer column.')
  }
  const page = normalize({ ...value, id: existing?.id || crypto.randomUUID(), title: value.title.trim(), path: canonicalPagePath(value.path) }, customPageTemplate)
  const oldPath = existing?.path || page.path
  const navbar = { ...current.navbar, links: updatePageLinks(current.navbar.links, oldPath, page.path, placements.label.trim(), placements.navbar) }
  if (placements.navbar && !findPagePlacements({ ...current, navbar }, page).navbar) navbar.links.push({ name: placements.label.trim(), path: page.path })
  const columns = current.footer.columns.map((column, index) => ({
    ...column, links: updatePageLinks(column.links, oldPath, page.path, placements.label.trim(), placements.footer && index === Number(placements.footerColumn)),
  }))
  if (placements.footer) {
    if (!columns.length) columns.push({ title: 'Quick Links', links: [] })
    const target = columns[Number(placements.footerColumn)] || columns[0]
    if (!target.links.some(link => canonicalPagePath(link.path.split(/[?#]/)[0]) === page.path)) target.links.push({ name: placements.label.trim(), path: page.path })
  }
  const customPages = existing ? current.customPages.map(item => item.id === page.id ? page : item) : [...current.customPages, page]
  writeContent({ ...current, customPages, navbar, footer: { ...current.footer, columns } })
  return page
}

export function deleteCustomPage(id) {
  const current = getContent()
  const page = current.customPages.find(item => item.id === id)
  if (!page) throw new Error('This page no longer exists.')
  writeContent({
    ...current,
    customPages: current.customPages.filter(item => item.id !== id),
    navbar: { ...current.navbar, links: updatePageLinks(current.navbar.links, page.path, '', '', false) },
    footer: { ...current.footer, columns: current.footer.columns.map(column => ({ ...column, links: updatePageLinks(column.links, page.path, '', '', false) })) },
  })
}

export function subscribeContent(listener) {
  const onStorage = event => {
    if (event.key === CONTENT_STORAGE_KEY || event.key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CONTENT_EVENT, listener)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CONTENT_EVENT, listener)
  }
}
