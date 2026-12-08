import { contentAccess } from '../src/dashboard/demo/contentAssignments'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardApp from '../src/dashboard/DashboardApp'
import { DEMO_STORAGE_KEY, dispatchDemo, getDemoState } from '../src/dashboard/demo/demoStore'
import { demoRoles } from '../src/dashboard/demo/demoData'
import { navigationFor } from '../src/dashboard/demo/navigation'

async function main() {
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost:5173/cdsdac/dashboard', pretendToBeVisual: true })
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Event: dom.window.Event, FormData: dom.window.FormData, IS_REACT_ACT_ENVIRONMENT: true })
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
let desktop = true
const resizeListeners = new Set()
window.matchMedia = () => ({ get matches() { return desktop }, addEventListener: (_, fn) => resizeListeners.add(fn), removeEventListener: (_, fn) => resizeListeners.delete(fn) })
window.HTMLElement.prototype.scrollTo = () => {}
window.HTMLElement.prototype.getClientRects = () => [{ width: 20, height: 20 }]
window.confirm = () => true
const { createRoot } = await import('react-dom/client')
let root
const render = async path => {
  root = createRoot(document.getElementById('root'))
  await act(async () => root.render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/cdsdac/*" element={<DashboardApp />} /></Routes></MemoryRouter>))
}
const find = selector => { const element = document.querySelector(selector); assert.ok(element, selector); return element }
const click = async element => { await act(async () => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))) }
const select = async (selector, value) => { await act(async () => { const element = find(selector); element.value = value; element.dispatchEvent(new window.Event('change', { bubbles: true })) }) }
const unmount = async () => { await act(async () => root.unmount()) }
const assignment = () => find('[aria-label="Active assignment"]').textContent

try {
  await render('/cdsdac/dashboard')
  assert.equal(document.querySelectorAll('[aria-label="Dashboard sidebar"]').length, 1)
  assert.equal(document.querySelectorAll('main').length, 1)
  const shellSidebar = find('[aria-label="Dashboard sidebar"]')
  for (const role of demoRoles) {
    await select('select[title="Demo role"]', role.id)
    assert.ok(assignment().includes(role.name))
    const headings = [...document.querySelectorAll('nav[aria-label="Dashboard"] h2')].map(item => item.textContent)
    assert.deepEqual(headings, navigationFor(role.id, getDemoState()).map(group => group.label))
    assert.equal(!!document.querySelector('button[aria-label="WCM"]'), !!contentAccess(getDemoState()))
    assert.strictEqual(find('[aria-label="Dashboard sidebar"]'), shellSidebar, 'The shared shell must persist across role changes')
  }
  await select('select[title="Demo role"]', 'district-department-leader')
  assert.ok(assignment().includes('District AY'))
  await select('select[title="Demo role"]', 'local-department-leader')
  const churchSelect = [...document.querySelectorAll('select')].find(element => element.id.endsWith('-church'))
  const departmentSelect = [...document.querySelectorAll('select')].find(element => element.id.endsWith('-department'))
  await select(`[id="${churchSelect.id}"]`, 'river')
  await select(`[id="${departmentSelect.id}"]`, 'sabbath-school')
  await select('select[aria-label="Reporting period"]', '2026-11')
  assert.ok(assignment().includes('Local Sabbath School'))
  assert.ok(assignment().includes('Riverstone SDA'))
  const stored = JSON.parse(window.localStorage.getItem(DEMO_STORAGE_KEY)).session
  await unmount()
  await render('/cdsdac/reports')
  assert.deepEqual(getDemoState().session, stored)
  assert.equal(find('h1').textContent, 'Reports')
  assert.ok(assignment().includes('Local Sabbath School'))
  assert.ok(document.body.textContent.includes('No matching reports'))
  const sidebar = find('[aria-label="Dashboard sidebar"]')
  await click(find('a[href="/cdsdac/profile"]'))
  assert.equal(find('h1').textContent, 'My profile')
  assert.strictEqual(find('[aria-label="Dashboard sidebar"]'), sidebar)
  await click(find('a[href="/cdsdac/notifications"]'))
  assert.equal(find('h1').textContent, 'Notifications')
  await click([...document.querySelectorAll('button')].find(button => button.textContent === 'Mark all as read'))
  assert.ok(find('a[aria-label^="Notifications,"]').getAttribute('aria-label').includes('0 unread'))
  // Mobile behaviour is exercised in a DOM, independent of browser pixel layout.
  desktop = false
  await act(async () => resizeListeners.forEach(listener => listener()))
  await click(find('button[aria-label="Open navigation"]'))
  assert.equal(find('button[aria-label="Open navigation"]').getAttribute('aria-expanded'), 'true')
  assert.ok(find('#dashboard-navigation').className.includes('fixed'))
  assert.ok(find('main').parentElement.hasAttribute('inert'))
  await act(async () => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
  assert.equal(find('button[aria-label="Open navigation"]').getAttribute('aria-expanded'), 'false')
  assert.ok(!find('main').parentElement.hasAttribute('inert'))
  assert.strictEqual(document.activeElement, find('button[aria-label="Open navigation"]'))
  await click(find('button[aria-label="Open navigation"]'))
  await click(find('a[href="/cdsdac/profile"]'))
  assert.equal(find('button[aria-label="Open navigation"]').getAttribute('aria-expanded'), 'false', 'Mobile navigation should close after selecting a page')
  await click(find('button[aria-label="Open navigation"]'))
  desktop = true
  await act(async () => resizeListeners.forEach(listener => listener()))
  assert.equal(find('button[aria-label="Open navigation"]').getAttribute('aria-expanded'), 'false', 'Resizing to desktop should release the mobile drawer')
  await click(find('button[aria-label="Collapse sidebar"]'))
  assert.ok(find('#dashboard-navigation').className.includes('lg:w-20'))
  await click(find('button[aria-label="Expand sidebar"]'))
  await select('select[title="Demo role"]', 'system-admin')
  await click(find('button[aria-label="WCM"]'))
  await click(find('a[href="/cdsdac/wcm/home"]'))
  assert.equal(document.querySelectorAll('main').length, 1)
  assert.ok(document.body.textContent.includes('Website Content Management'))
  assert.ok(document.body.textContent.includes('Save changes'))
  assert.strictEqual(find('[aria-label="Dashboard sidebar"]'), sidebar)
  await click(find('a[href="/cdsdac/wcm/pages"]'))
  assert.ok(document.body.textContent.includes('Your next page starts here'))
  await click(find('a[href="/cdsdac/wcm/pages/new"]'))
  assert.ok(document.body.textContent.includes('Create page'))
  await act(async () => dispatchDemo({ type: 'session', value: { role: 'local-treasurer' } }))
  await unmount()
  await render('/cdsdac/members')
  assert.ok(document.body.textContent.includes('outside the current role'))
  assert.ok(assignment().includes('Local Church Treasurer'))
  console.log('Dashboard DOM checks passed: eight role menus, one persistent shell, assignment refresh, scoped deep links, shared account screens, mobile drawer and existing WCM screens.')
} finally {
  if (root) await unmount()
  dom.window.close()
}

}
main().catch(error => { console.error(error); process.exitCode = 1 })
