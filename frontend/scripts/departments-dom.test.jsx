import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardApp from '../src/dashboard/DashboardApp'
import { dispatchDemo, getDemoState } from '../src/dashboard/demo/demoStore'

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
  dispatchDemo({ type: 'session', value: { role: 'local-department-leader', churchId: 'cedar', departmentId: 'ay', periodId: '2026-12' } })
  await render('/cdsdac/reports')
  await click([...document.querySelectorAll('button')].find(row => row.textContent === 'View'))
  await click([...document.querySelectorAll('button')].find(row => row.textContent === 'Edit report'))
  const submit = [...document.querySelectorAll('button')].find(row => row.textContent === 'Submit report')
  await act(async () => submit.form.dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: submit })))
  assert.equal(getDemoState().reports.find(row => row.id === 'r1').status, 'Submitted')
  await select('select[title="Demo role"]', 'district-department-leader')
  assert.ok(document.querySelector('[aria-label="Local Department Reports"]'))
  assert.ok(document.body.textContent.includes('Youth service afternoon'))
  assert.ok(!document.body.textContent.includes('Sabbath School lesson circle'))
  await click([...document.querySelectorAll('button')].find(row => row.textContent === 'Review'))
  assert.ok(document.querySelector('[aria-label="Close dialog"]'))
  await click([...document.querySelectorAll('button')].find(row => row.textContent === 'Approve report'))
  assert.equal(getDemoState().reports.find(row => row.id === 'r1').status, 'Approved')
  const departmentSelect = [...document.querySelectorAll('select')].find(row => row.id.endsWith('-department'))
  await select(`[id="${departmentSelect.id}"]`, 'sabbath-school')
  assert.ok(document.body.textContent.includes('Sabbath School lesson circle'))
  assert.ok(!document.body.textContent.includes('Youth service afternoon'))
  await click(find('a[href="/cdsdac/programmes"]'))
  assert.ok(document.body.textContent.includes('Sabbath School district planning forum'))
  await click([...document.querySelectorAll('button')].find(row => row.textContent === 'View'))
  assert.ok(document.querySelector('dialog').textContent.includes('District-wide'))
  await click(find('[aria-label="Close dialog"]'))
  await click(find('a[href="/cdsdac/department-attendance"]'))
  assert.ok(document.body.textContent.includes('27'))
  assert.ok(document.body.textContent.includes('Not reported'))
  await click(find('a[href="/cdsdac/department-district-reports"]'))
  await click([...document.querySelectorAll('button')].find(row => row.textContent.includes('Create report')))
  assert.ok(document.querySelector('dialog').textContent.includes('Sabbath School district planning forum'))
  console.log('Department DOM checks passed: local submission, district inbox review, department switching, programme detail, attendance summaries and district report form.')
} finally { if (root) await unmount(); dom.window.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })

