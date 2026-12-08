import staticImages from './static-images.generated.js'

export function resolveStaticImage(value) {
  if (typeof value !== 'string') return value
  const match = value.match(/^([^?#]*)([?#].*)?$/)
  const imageUrl = staticImages[match[1]]
  return imageUrl ? `${imageUrl}${match[2] || ''}` : value
}

export function resolveStaticImages(value) {
  if (typeof value === 'string') return resolveStaticImage(value)
  if (Array.isArray(value)) return value.map(resolveStaticImages)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolveStaticImages(item)]))
  }
  return value
}
