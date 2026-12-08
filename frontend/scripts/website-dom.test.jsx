import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardApp from '../src/dashboard/DashboardApp'
import { getDemoState } from '../src/dashboard/demo/demoStore'
import { dispatchDemo } from '../src/dashboard/demo/demoStore'
import WebsiteApp from '../src/website/WebsiteApp'
import { getContent, saveContentSection, CONTENT_STORAGE_KEY } from '../src/content/contentStore'
import { wcmSections } from '../src/content/defaults'

async function main() {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost:5173/cdsdac/dashboard', pretendToBeVisual: true })
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Event: dom.window.Event, FormData: dom.window.FormData, IS_REACT_ACT_ENVIRONMENT: true })
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
  window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} })
  window.HTMLElement.prototype.scrollTo = () => {}
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  window.confirm = () => true
  const { createRoot } = await import('react-dom/client')
  let root
  const render = async path => {
    root = createRoot(document.getElementById('root'))
    await act(async () => root.render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/cdsdac/*" element={<DashboardApp />} /><Route path="/*" element={<WebsiteApp />} /></Routes></MemoryRouter>))
  }
  const click = async element => { assert.ok(element, 'Clickable control must exist'); await act(async () => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))) }
  const button = (text, container = document) => [...container.querySelectorAll('button')].find(item => item.textContent.trim() === text)
  const link = href => document.querySelector(`a[href="${href}"]`)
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
  const website = () => document.querySelector('section[aria-label="Website"]')
  try {
    await render('/cdsdac/dashboard')
    const shell = document.querySelector('[aria-label="Dashboard sidebar"]')
    await click([...document.querySelectorAll('button')].find(row => row.textContent.startsWith('Preview Local contributor')))
    assert.equal(getDemoState().session.role, 'local-church-clerk')
    assert.ok(document.querySelector('fieldset[disabled]'))
    assert.ok(website().textContent.includes('Site Pages'))
    await click(link('/cdsdac/wcm/events'))
    const titleInput = [...document.querySelectorAll('[data-wcm-content] label')].find(row => row.textContent === 'Title')
    assert.ok(document.getElementById(titleInput.htmlFor).matches(':disabled'))
    assert.ok(button('Save changes').matches(':disabled'))
    const before = window.localStorage.getItem(CONTENT_STORAGE_KEY)
    await click(button('Save changes'))
    assert.equal(window.localStorage.getItem(CONTENT_STORAGE_KEY), before)
    await click([...document.querySelectorAll('button')].find(row => row.textContent.startsWith('Preview District website editor')))
    assert.equal(getDemoState().session.role, 'district-clerk')
    assert.ok(!document.querySelector('fieldset[disabled]'))
    assert.strictEqual(document.querySelector('[aria-label="Dashboard sidebar"]'), shell)
    await click(link('/cdsdac/wcm/events'))
    const titleLabel = [...document.querySelectorAll('[data-wcm-content] label')].find(row => row.textContent === 'Title')
    await fill(document.getElementById(titleLabel.htmlFor), 'Shared website events verification')
    assert.ok(document.body.textContent.includes('Unsaved changes'))
    await submit(document.querySelector('[data-wcm-content] form'))
    assert.equal(getContent().events.title, 'Shared website events verification')
    assert.ok(document.body.textContent.includes('All changes saved'))
    await unmount()
    for (const section of wcmSections) {
      await render(`/cdsdac/wcm/${section.id}`)
      assert.ok(document.querySelector('[data-wcm-content]'), section.id)
      assert.ok(document.body.textContent.includes('Save changes'), section.id)
      assert.ok(!document.body.textContent.includes('outside the current role'))
      await unmount()
    }
    await render('/cdsdac/wcm')
    assert.ok(document.querySelector('[data-wcm-content]'))
    await unmount()
    await render('/cdsdac/wcm/pages/new')
    await fill(document.querySelector('#page-title'), 'Website verification page')
    await submit(document.querySelector('[data-wcm-content] form'))
    assert.ok(getContent().customPages.some(row => row.path === '/website-verification-page'))
    assert.ok(document.body.textContent.includes('Edit page'))
    await unmount()
    await act(async () => dispatchDemo({ type: 'session', value: { role: 'local-treasurer' } }))
    await render('/cdsdac/wcm/home')
    assert.ok(document.body.textContent.includes('outside the current role'))
    assert.ok(!document.querySelector('[data-wcm-content]'))
    assert.ok(!website().textContent.includes('Site Pages'))
    await unmount()
    const home = structuredClone(getContent().home); home.verse.useDailyVerse = false
    saveContentSection('home', home)
    for (const path of ['/', '/about', '/events', '/gallery', '/sermons', '/contact', '/donate', '/departments', '/departments/youth', '/website-verification-page']) {
      await render(path)
      assert.ok(document.querySelector('main'), path)
      assert.ok(!document.querySelector('[aria-label="Dashboard sidebar"]'), path)
      assert.ok(!document.body.textContent.includes('Page Not Found'), path)
      if (path === '/events') assert.ok(document.body.textContent.includes('Shared website events verification'))
      if (path === '/website-verification-page') assert.ok(document.body.textContent.includes('Website verification page'))
      await unmount()
    }
    console.log('Website DOM checks passed: content assignment previews, read-only contributor, editor save, 14 existing WCM editors, legacy redirect, custom-page creation, denied access and public routes.')
  } finally { if (root) await unmount(); dom.window.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
