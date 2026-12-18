import { refreshWebsiteContent } from '../src/content/useWebsiteContent'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardApp from '../src/dashboard/DashboardApp'


import WebsiteApp from '../src/website/WebsiteApp'
import { setContentFromApi } from '../src/content/contentStore'
import { defaultContent } from '../src/content/defaults'

async function main() {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost:5173/cdsdac/dashboard', pretendToBeVisual: true })
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Event: dom.window.Event, FormData: dom.window.FormData, IS_REACT_ACT_ENVIRONMENT: true })
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
  window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} })
  window.HTMLElement.prototype.scrollTo = () => {}
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  window.scrollTo = () => {}
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  window.confirm = () => true
  const { createRoot } = await import('react-dom/client')
  let root
  const render = async path => {
    root = createRoot(document.getElementById('root'))
    await act(async () => root.render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/cdsdac/*" element={<DashboardApp />} /><Route path="/*" element={<WebsiteApp />} /></Routes></MemoryRouter>))
  }
  const click = async element => { assert.ok(element, 'Clickable control must exist'); await act(async () => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))) }
  const fill = async (element, value) => {
    assert.ok(element)
    await act(async () => {
      const prototype = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value)
      element.dispatchEvent(new window.Event('input', { bubbles: true }))
    })
  }
  const submit = async form => { await act(async () => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))) }
  const unmount = async () => { await act(async () => root.unmount()); root = null }

  globalThis.fetch = async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ data: { sections: defaultContent, customPages: [] } }) })
  try {
    for (const path of ['/about', '/departments', '/departments/youth', '/departments/women', '/departments/men', '/departments/children', '/departments/sabbath-school', '/events', '/sermons', '/gallery', '/contact']) {
      await render(path)
      assert.equal(document.querySelectorAll('main h1').length, 1, path)
      assert.ok(document.querySelector('main header'), path)
      assert.ok(!document.querySelector('main').textContent.includes('Demo content'), path)
      await unmount()
    }
    const managed = structuredClone(defaultContent)
    managed.about.story.description = 'Updated district story'
    managed.about.localChurches[0].title = 'Updated local church'
    managed.women.leader.name = 'Updated leader name'
    managed.women.logo='/images/test-women-logo.png'
    managed.departments.sections.find(card=>card.linkUrl==='/departments/women').image='/images/old-thumbnail.jpg'
    managed.women.sections[0].description = 'Updated women mission'
    managed.women.resources[0].links[0].url = 'https://example.com/resource'
    await act(async () => setContentFromApi({ sections: managed }))
    await render('/departments')
    const womenCard=[...document.querySelectorAll('main article')].find(card=>card.querySelector('a[href="/departments/women"]'))
    assert.equal(womenCard.querySelector('img').getAttribute('src'),managed.women.logo)
    assert.ok(womenCard.querySelector('img').className.includes('object-contain'))
    await unmount()
    await render('/about')
    assert.ok(document.body.textContent.includes('Updated district story'))
    assert.ok(document.body.textContent.includes('Updated local church'))
    await unmount()
    await render('/departments/women')
    assert.ok(document.body.textContent.includes('Updated leader name'))
    assert.ok(document.body.textContent.includes('Updated women mission'))
    assert.ok(document.querySelector('a[href="https://example.com/resource"]'))
    await unmount()
    await act(async () => setContentFromApi({ sections: defaultContent }))
    await render('/events')
    await fill(document.querySelector('input[type="search"]'), 'no-result-test')
    assert.ok(document.body.textContent.includes('No matching items'))
    await fill(document.querySelector('input[type="search"]'), 'Sabbath')
    assert.equal(document.querySelectorAll('main article').length, 1)
    await unmount()
    const campContent=structuredClone(defaultContent)
    campContent.home.verse.useDailyVerse=false
    Object.assign(campContent.events,{title:'Synthetic Youth Camp',intro:'Synthetic camp details',includeHeaderAsCard:true,date:'23–31 December 2026',time:'9:00 AM',venue:'Synthetic camp venue'})
    await act(async()=>setContentFromApi({sections:campContent,customPages:[]}))
    await render('/')
    const announcement=document.querySelector('section[aria-label="Announcement"]')
    assert.ok(announcement.textContent.includes('Announcement'))
    assert.ok(announcement.querySelector('a[href="/events"]'))
    assert.ok(!announcement.textContent.includes('Give Online'))
    assert.ok(document.querySelector('main').textContent.includes('Synthetic Youth Camp'),'Published event cards must appear on the homepage')
    assert.ok(document.querySelector('a[href="/events/synthetic-youth-camp"]'))
    for(const id of ['youth','women','men'])assert.ok([...document.querySelectorAll('main img')].some(image=>image.getAttribute('src')===campContent[id].logo && image.alt.includes('logo')),'Homepage ministry cards must use ministry logos')
    for(const value of ['23–31 December 2026','9:00 AM','Synthetic camp venue'])assert.ok(document.querySelector('main').textContent.includes(value))
    await unmount()
    await render('/events/synthetic-youth-camp')
    assert.ok(document.querySelector('h1').textContent.includes('Synthetic Youth Camp'))
    for(const value of ['23–31 December 2026','9:00 AM','Synthetic camp venue'])assert.ok(document.querySelector('main').textContent.includes(value))
    await unmount()
    await act(async()=>setContentFromApi({sections:defaultContent,customPages:[]}))
    await render('/gallery')
    await click(document.querySelector('button[aria-label^="View photograph:"]'))
    assert.ok(document.querySelector('dialog[open]'))
    const first = document.querySelector('dialog h2').textContent
    await click(document.querySelector('[aria-label="Next photograph"]'))
    assert.notEqual(document.querySelector('dialog h2').textContent, first)
    await click(document.querySelector('[aria-label="Previous photograph"]'))
    assert.equal(document.querySelector('dialog h2').textContent, first)
    await click(document.querySelector('[aria-label="Close photograph"]'))
    assert.ok(!document.querySelector('dialog'))
    await unmount()
    await render('/contact')
    const inputs = document.querySelectorAll('main form input')
    await fill(inputs[0], 'Visitor')
    await fill(inputs[1], 'visitor@example.com')
    await fill(document.querySelector('main textarea'), 'I would like to visit.')
    await submit(document.querySelector('main form'))
    assert.ok(document.querySelector('[role="status"]').textContent.includes('Nothing has been sent yet'))
    const mail = document.querySelector('a[href^="mailto:"][href*="body="]')
    assert.ok(mail.href.includes('visitor%40example.com'))
    assert.ok(document.querySelector('main').textContent.includes('9:00 AM'))
    await unmount()
    await render('/sermons')
    const replacement = structuredClone(defaultContent)
    replacement.sermons.sections = [{ title: 'WCM recording', description: 'Edited sermon', image: '', imageAlt: '', linkLabel: 'Listen', linkUrl: 'https://example.com/recording.mp3' }]
    await act(async () => setContentFromApi({ sections: replacement, customPages: [] }))
    assert.ok(document.querySelector('audio[controls]'))
    assert.ok(document.body.textContent.includes('WCM recording'))
    replacement.sermons.sections = []
    await act(async () => setContentFromApi({ sections: replacement, customPages: [] }))
    assert.ok(document.body.textContent.includes('No matching items'))
    await unmount()
    await act(async () => setContentFromApi({ sections: { about: {} } }))
    await render('/about')
    assert.ok(document.querySelector('main').textContent.includes('Content Unavailable'))
    globalThis.fetch = async () => { throw new Error('Temporary connection failure') }
    await click([...document.querySelectorAll('main button')].find(button => button.textContent === 'Reload'))
    assert.ok(document.querySelector('main').textContent.includes('Content Unavailable'))
    globalThis.fetch = async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ data: { sections: defaultContent, customPages: [] } }) })
    await click([...document.querySelectorAll('main button')].find(button => button.textContent === 'Reload'))
    assert.ok(document.querySelector('main').textContent.includes(defaultContent.about.title))
    assert.ok(!document.querySelector('main').textContent.includes('Content Unavailable'))
    await act(async () => refreshWebsiteContent(true))
    console.log('Public page checks passed: all requested routes, ministry details, WCM updates, empty states, event search, gallery viewer, honest contact email and sermon playback.')
  } finally { if (root) await unmount(); dom.window.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
