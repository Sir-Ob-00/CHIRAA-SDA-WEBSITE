import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardApp from '../src/dashboard/DashboardApp'
import { dispatchDemo } from '../src/dashboard/demo/demoStore'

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

window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
window.HTMLDialogElement.prototype.close = function () { this.open = false }
try {
  dispatchDemo({ type: 'session', value: { role: 'district-pastor', churchId: 'cedar', periodId: '2026-12' } })
  await render('/cdsdac/dashboard')
  assert.ok(document.querySelector('[aria-label="District Pastor overview"]'))
  for (const label of ['Reporting status', 'Upcoming programmes', 'Recent district activity']) assert.ok(document.body.textContent.includes(label))
  assert.ok(!document.body.textContent.includes('Content Approvals'))
  assert.ok(!document.querySelector('a[href="/cdsdac/finance"]'))
  await click(find('a[href="/cdsdac/churches/river"]'))
  assert.ok(document.querySelector('[aria-label="Riverstone SDA report summary"]'))
  assert.ok(document.body.textContent.includes('Submitted'))
  await click(find('a[href="/cdsdac/reports?church=river"]'))
  assert.ok(!document.querySelector('[aria-label="Cedar Grove SDA report summary"]'))
  assert.ok(document.body.textContent.includes('860'))
  await click([...document.querySelectorAll('button')].find(row => row.textContent === 'Open report'))
  assert.ok(document.querySelector('dialog').textContent.includes('Fellowship and encouragement'))
  assert.ok(document.querySelector('dialog').textContent.includes('Shared report history'))
  await click(find('[aria-label="Close dialog"]'))
  await click(find('a[href="/cdsdac/district-calendar"]'))
  assert.ok(document.querySelector('[aria-label="Programme calendar 2026-12"]'))
  await click(find('[aria-label="Show programmes on 2026-12-05: 3"]'))
  const agenda = [...document.querySelectorAll('h2')].find(row => row.textContent.includes('Programme agenda')).parentElement.parentElement
  assert.ok(agenda.textContent.includes('Youth service afternoon'))
  assert.ok(!agenda.textContent.includes('Youth leadership circle'))
  await click([...document.querySelectorAll('button')].find(row => row.textContent === 'View programme'))
  assert.ok(document.querySelector('dialog').textContent.includes('Expected attendance:'))
  await click(find('[aria-label="Close dialog"]'))
  await select('select[aria-label="Reporting period"]', '2027-01')
  assert.ok(document.body.textContent.includes('No programmes in this period'))
  await click(find('a[href="/cdsdac/reports"]'))
  assert.ok(document.body.textContent.includes('Not submitted'))
  assert.ok(document.body.textContent.includes('No shared department reports'))
  await select('select[aria-label="Reporting period"]', '2026-11')
  assert.ok(document.body.textContent.includes('November AY reflection'))
  assert.ok(!document.body.textContent.includes('Sabbath School lesson circle'))
  console.log('Pastor DOM checks passed: navigation, overview, congregation summary, report filtering, shared details, calendar day selection and empty periods.')
} finally { if (root) await unmount(); dom.window.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })

