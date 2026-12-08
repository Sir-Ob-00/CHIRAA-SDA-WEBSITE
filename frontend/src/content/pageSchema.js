export const customPageTemplate = {
  id: '', path: '', title: '', intro: '', image: '', imageAlt: '',
  sections: [{ title: 'New section', description: '', image: '', imageAlt: '', linkLabel: '', linkUrl: '' }],
}

const builtInPaths = ['/about', '/events', '/sermons', '/gallery', '/contact', '/donate']
const reservedPrefixes = ['/cdsdac', '/departments', '/assets', '/src', '/public', '/node_modules', '/images', '/logos']

export function pageSlug(title) {
  return '/' + title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function canonicalPagePath(path) {
  return path.trim().toLowerCase().replace(/\/+$/, '') || '/'
}

export function validatePagePath(path, pages, id = '') {
  const canonical = canonicalPagePath(path)
  if (!/^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(canonical)) {
    return 'Use a URL such as /our-story or /news/updates, with lowercase letters, numbers and hyphens.'
  }
  if (builtInPaths.includes(canonical) || reservedPrefixes.some(prefix => canonical === prefix || canonical.startsWith(prefix + '/'))) {
    return 'That URL belongs to an existing page or project folder. Choose another URL.'
  }
  if (pages.some(page => page.id !== id && page.path === canonical)) return 'Another page already uses that URL.'
  return ''
}

export function findCustomPage(pages, pathname) {
  return pages.find(page => page.path === canonicalPagePath(pathname))
}

export function pointsToPage(link, path) {
  return canonicalPagePath(link.path.split(/[?#]/)[0]) === path
}

export function findPagePlacements(content, page) {
  const findLink = links => {
    for (const link of links) {
      if (pointsToPage(link, page.path)) return link
      const nested = findLink(link.dropdown || link.subDropdown || [])
      if (nested) return nested
    }
  }
  const navbarLink = findLink(content.navbar.links)
  const footerColumn = content.footer.columns.findIndex(column => findLink(column.links))
  const footerLink = footerColumn >= 0 ? findLink(content.footer.columns[footerColumn].links) : null
  return {
    navbar: !!navbarLink,
    footer: !!footerLink,
    label: navbarLink?.name || footerLink?.name || page.title,
    footerColumn: footerColumn >= 0 ? footerColumn : Math.max(0, content.footer.columns.findIndex(column => column.title === 'Quick Links')),
  }
}

// Keep existing link positions and submenus when renaming a page. If a menu's
// parent page is removed, promote its children rather than deleting their links.
export function updatePageLinks(links, oldPath, nextPath, label, keep, depth = 0) {
  return links.flatMap(link => {
    const updated = { ...link }
    for (const key of ['dropdown', 'subDropdown']) {
      if (updated[key]) updated[key] = updatePageLinks(updated[key], oldPath, nextPath, label, keep, depth + 1)
    }
    if (!oldPath || !pointsToPage(link, oldPath)) return [updated]
    if (keep) {
      updated.path = nextPath + link.path.slice(link.path.split(/[?#]/)[0].length)
      updated.name = label
      return [updated]
    }
    return (updated.dropdown || updated.subDropdown || []).map(child => {
      if (depth === 0 && child.subDropdown) {
        const { subDropdown, ...rest } = child
        return { ...rest, dropdown: subDropdown }
      }
      return child
    })
  })
}
