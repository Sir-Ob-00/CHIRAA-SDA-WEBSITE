import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true } })
const originalWindow = globalThis.window

try {
  const { defaultContent, wcmSections } = await server.ssrLoadModule('/src/content/defaults.js')
  const store = await server.ssrLoadModule('/src/content/contentStore.js')
  const schema = await server.ssrLoadModule('/src/content/pageSchema.js')
  const imageResolver = await server.ssrLoadModule('/src/content/staticImages.js')
  const staticImageMap = await server.ssrLoadModule('/src/content/static-images.generated.js')
  const asset = 'asset:11111111-1111-4111-8111-111111111111'
  assert.equal(store.isContentUrl(asset), true)
  assert.equal(store.isContentUrl('asset:invalid'), false)
  assert.equal(store.normalizeContent({ image: asset }, { image: '' }).image, asset)
  const records = new Map()
  const browser = new EventTarget()
  browser.localStorage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
  }
  globalThis.window = browser

  assert.equal(wcmSections.length, 15)
  assert.equal(Object.keys(defaultContent.home).length, 9)
  assert.ok('hero' in defaultContent.home)
  assert.ok(!('newsletter' in defaultContent.home))
  assert.ok(wcmSections.some(section => section.id === 'sabbath-school'))
  assert.ok(!wcmSections.some(section => section.id === 'music'))
  for (const id of ['youth', 'women', 'men', 'children', 'sabbath-school']) {
    const draft = structuredClone(defaultContent[id])
    draft.leader.name = 'Updated leader'
    draft.heroSlides[0].src = '/images/updated.jpg'
    draft.sections[0].description = 'Updated mission'
    assert.deepEqual(store.normalizeContent(draft, defaultContent[id]), draft)
  }
  assert.ok(Object.keys(staticImageMap.default).length >= 38, 'Migrated website images retain their Cloudinary mappings')
  assert.ok(Object.values(staticImageMap.default).every(url => url.startsWith('https://res.cloudinary.com/')))
  assert.equal(imageResolver.resolveStaticImage('/images/1.jpg?width=320'), `${staticImageMap.default['/images/1.jpg']}?width=320`)
  assert.deepEqual(store.getContent(), defaultContent)
  assert.deepEqual(store.getContent().customPages, [], 'Existing installations start without custom pages')

  let notifications = 0
  const unsubscribe = store.subscribeContent(() => notifications++)
  const home = structuredClone(defaultContent.home)
  home.pastorWelcome.heading = 'A welcome edited in WCM'
  home.verse.useDailyVerse = false
  home.verse.verseText = 'An edited verse'
  home.gallery.images.push({ src: '/images/1.jpg', alt: 'New image' })
  store.saveContentSection('home', home)
  assert.equal(notifications, 1)
  assert.equal(store.getContent().home.pastorWelcome.heading, 'A welcome edited in WCM')
  assert.equal(store.getContent().home.verse.verseText, 'An edited verse')
  assert.equal(store.getContent().home.gallery.images.length, 7)
  assert.strictEqual(store.getContent(), store.getContent(), 'Snapshots must stay stable until storage changes')

  const navbar = structuredClone(defaultContent.navbar)
  navbar.links.push({ name: 'Visit', path: '/contact' })
  navbar.links[2].dropdown[0].subDropdown.push({ name: 'Youth news', path: '/departments/youth/news' })
  store.saveContentSection('navbar', navbar)
  assert.deepEqual(store.getContent().navbar, navbar, 'Nested navigation must survive a save')
  assert.equal(store.getContent().home.pastorWelcome.heading, home.pastorWelcome.heading, 'Saving one section must preserve others')

  // Removing a menu must turn it back into a normal link.
  delete navbar.links[2].dropdown
  store.saveContentSection('navbar', navbar)
  assert.ok(!('dropdown' in store.getContent().navbar.links[2]))

  const gallery = structuredClone(defaultContent.gallery)
  gallery.sections = []
  store.saveContentSection('gallery', gallery)
  assert.deepEqual(store.getContent().gallery.sections, [])

  for (const url of ['javascript:alert(1)', 'data:text/html,unsafe', '//other.example', '/\\other.example', 'java\nscript:alert(1)']) {
    assert.equal(store.isContentUrl(url), false, url)
    assert.throws(() => store.saveContentSection('contact', { ...defaultContent.contact, directionsUrl: url }))
  }
  for (const url of ['/contact', 'https://example.org', 'mailto:church@example.org', 'tel:+233123456', '#mission', '']) assert.equal(store.isContentUrl(url), true, url)

  // Creating one page also creates its selected menu links in one storage write.
  const pageDraft = { ...structuredClone(schema.customPageTemplate), title: 'Our Story', path: '/our-story', intro: 'Our custom introduction' }
  const bothMenus = { navbar: true, footer: true, footerColumn: 1, label: 'Our Story' }
  let page = store.saveCustomPage(pageDraft, bothMenus)
  assert.ok(page.id)
  assert.equal(store.getContent().customPages.length, 1)
  assert.equal(schema.findCustomPage(store.getContent().customPages, '/our-story/').intro, 'Our custom introduction')
  assert.ok(schema.findPagePlacements(store.getContent(), page).navbar)
  assert.ok(schema.findPagePlacements(store.getContent(), page).footer)
  store.saveCustomPage(page, bothMenus)
  assert.equal(store.getContent().navbar.links.filter(link => link.path === '/our-story').length, 1, 'Repeated saves must not duplicate navbar links')
  assert.equal(store.getContent().footer.columns[1].links.filter(link => link.path === '/our-story').length, 1, 'Repeated saves must not duplicate footer links')
  assert.equal(store.getContent().home.pastorWelcome.heading, home.pastorWelcome.heading, 'Page creation must preserve other WCM content')
  assert.throws(() => store.saveCustomPage(pageDraft, bothMenus), /already uses/)
  for (const path of ['/about', '/events', '/cdsdac', '/cdsdac/new', '/departments/music', '/assets/page', '/', '/bad path', '/bad?query', '/bad#anchor']) {
    assert.ok(schema.validatePagePath(path, store.getContent().customPages), path)
  }
  assert.equal(schema.pageSlug('Our Church Story'), '/our-church-story')

  page = store.saveCustomPage({ ...page, title: 'Our Journey', path: '/our-journey' }, { ...bothMenus, label: 'Our Journey', footerColumn: 0 })
  assert.equal(schema.findCustomPage(store.getContent().customPages, '/our-story'), undefined)
  assert.equal(store.getContent().navbar.links.at(-1).path, '/our-journey')
  assert.equal(store.getContent().navbar.links.at(-1).name, 'Our Journey')
  assert.equal(store.getContent().footer.columns[1].links.some(link => link.path === '/our-story'), false)
  assert.ok(store.getContent().footer.columns[0].links.some(link => link.path === '/our-journey'))

  // Existing links can be moved into submenus using the Navbar editor.
  const nestedNav = structuredClone(store.getContent().navbar)
  nestedNav.links = nestedNav.links.filter(link => link.path !== page.path)
  nestedNav.links[0].dropdown = [{ name: 'Our Journey', path: page.path, subDropdown: [{ name: 'Contact', path: '/contact' }] }]
  store.saveContentSection('navbar', nestedNav)
  page = store.saveCustomPage({ ...page, path: '/our-history' }, { ...bothMenus, label: 'History', footerColumn: 0 })
  assert.equal(store.getContent().navbar.links[0].dropdown[0].path, '/our-history')
  assert.equal(store.getContent().navbar.links[0].dropdown[0].subDropdown[0].path, '/contact')
  assert.equal(store.getContent().navbar.links.some(link => link.path === page.path), false, 'Keep nested placement when updating a page')

  store.saveCustomPage(page, { ...bothMenus, navbar: false, footer: false })
  assert.equal(schema.findPagePlacements(store.getContent(), page).navbar, false)
  assert.equal(schema.findPagePlacements(store.getContent(), page).footer, false)
  assert.equal(store.getContent().navbar.links[0].dropdown[0].path, '/contact', 'Unlinking a submenu parent must preserve its children')
  assert.ok(schema.findCustomPage(store.getContent().customPages, page.path), 'A page remains accessible with neither menu selected')

  store.saveContentSection('footer', { ...defaultContent.footer, columns: [] })
  store.saveCustomPage(page, { ...bothMenus, footerColumn: 0 })
  assert.equal(store.getContent().footer.columns[0].title, 'Quick Links')
  assert.equal(store.getContent().footer.columns[0].links[0].path, page.path)
  store.deleteCustomPage(page.id)
  assert.equal(store.getContent().customPages.length, 0)
  assert.equal(store.getContent().navbar.links.some(link => link.path === page.path), false)
  assert.equal(store.getContent().footer.columns[0].links.length, 0)
  assert.throws(() => store.saveCustomPage(page, bothMenus), /no longer exists/)

  // Simulate another tab updating storage.
  records.set(store.CONTENT_STORAGE_KEY, JSON.stringify({ version: 1, content: { ...store.getContent(), contact: { ...defaultContent.contact, title: 'Updated in another tab' } } }))
  const storageEvent = new Event('storage')
  storageEvent.key = store.CONTENT_STORAGE_KEY
  browser.dispatchEvent(storageEvent)
  assert.equal(store.getContent().contact.title, 'Updated in another tab')

  records.set(store.CONTENT_STORAGE_KEY, '{invalid JSON')
  assert.deepEqual(store.getContent(), defaultContent)
  records.set(store.CONTENT_STORAGE_KEY, JSON.stringify({ version: 1, content: { navbar: { links: null }, home: { gallery: { images: 'invalid' } } } }))
  assert.deepEqual(store.getContent().home.gallery.images, defaultContent.home.gallery.images)
  assert.deepEqual(store.getContent().navbar.links, defaultContent.navbar.links)
  browser.localStorage.setItem = () => { throw new Error('Storage quota exceeded') }
  const beforeFailure = structuredClone(store.getContent())
  assert.throws(() => store.saveContentSection('about', defaultContent.about), /Storage quota exceeded/)
  assert.throws(() => store.saveCustomPage(pageDraft, bothMenus), /Storage quota exceeded/)
  assert.deepEqual(store.getContent(), beforeFailure, 'Failed writes must leave both pages and menus unchanged')
  unsubscribe()
  const count = notifications
  browser.dispatchEvent(storageEvent)
  assert.equal(notifications, count, 'Unsubscribing must remove both event listeners')
  store.setContentFromApi({
    sections: { about: { title: 'Published on the server', image: '/images/1.jpg' } },
    customPages: [{
      id: 'server-page',
      title: 'Server page',
      path: '/server-page',
      intro: 'Loaded from the API',
      placements: { navbar: true, footer: true, footerColumn: 1, label: 'Server page' },
    }],
  })
  assert.equal(store.getContent().about.title, 'Published on the server')
  assert.equal(store.getContent().about.image, staticImageMap.default['/images/1.jpg'])
  assert.equal(store.getContent().about.intro, defaultContent.about.intro, 'Unstored WCM fields use the established defaults')
  assert.equal(store.getContent().customPages[0].id, 'server-page')
  assert.ok(store.getContent().navbar.links.some(link => link.path === '/server-page'))
  assert.ok(store.getContent().footer.columns[1].links.some(link => link.path === '/server-page'))
  console.log('Content checks passed: WCM persistence, custom page creation, routing, menu placement, renaming, deletion, nested menus, reserved URLs and atomic storage failures.')
} finally {
  globalThis.window = originalWindow
  await server.close()
}
