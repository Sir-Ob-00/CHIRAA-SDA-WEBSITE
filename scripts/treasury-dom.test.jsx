import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardApp from '../src/dashboard/DashboardApp'
import { getDemoState } from '../src/dashboard/demo/demoStore'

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
    await act(async () => root.render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/cdsdac/*" element={<DashboardApp />} /></Routes></MemoryRouter>))
  }
  const click = async element => { assert.ok(element, 'Clickable control must exist'); await act(async () => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))) }
  const button = (text, container = document) => [...container.querySelectorAll('button')].find(item => item.textContent.trim() === text)
  const link = href => document.querySelector(`a[href="${href}"]`)
  const select = async (selector, value) => { await act(async () => { const element = document.querySelector(selector); assert.ok(element, selector); element.value = value; element.dispatchEvent(new window.Event('change', { bubbles: true })) }) }
  const fill = async (label, value, container = document) => {
    const wrapper = [...container.querySelectorAll('label')].find(item => item.firstElementChild?.textContent === label)
    assert.ok(wrapper, label)
    const element = wrapper.querySelector('input, select, textarea')
    await act(async () => {
      if (element.tagName === 'SELECT') { element.value = value; element.dispatchEvent(new window.Event('change', { bubbles: true })) }
      else { const prototype = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value); element.dispatchEvent(new window.Event('input', { bubbles: true })) }
    })
  }
  const submit = async (form, label) => { await act(async () => form.dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: label ? button(label, form) : undefined }))) }
  const reportId = 'treasury-cedar-2026-12'
  const report = () => getDemoState().treasuryReports.find(row => row.id === reportId)
  try {
    await render('/cdsdac/dashboard')
    await select('select[title="Demo role"]', 'local-treasurer')
    assert.ok(document.querySelector('select[aria-label="Reporting period"]'))
    assert.deepEqual([...document.querySelectorAll('section[aria-label="Local Church Operations"] a')].map(item => item.textContent), ['Overview', 'Receipts and Giving', 'Expenses', 'Supporting Documents', 'Treasury Reports'])
    await click(link('/cdsdac/treasury-receipts'))
    assert.ok(document.querySelector('main').textContent.includes('Sample Member 001'))
    await click(link('/cdsdac/treasury-expenses'))
    assert.ok(document.querySelector('main').textContent.includes('Programme supplies'))
    await click(link('/cdsdac/treasury-documents'))
    assert.ok(document.querySelector('main').textContent.includes('Offering count sheet'))
    await click(link('/cdsdac/treasury-reports'))
    await click(link(`/cdsdac/treasury-reports/${reportId}`))
    await fill('Treasury summary', 'Cedar Grove sample treasury report for December.')
    await submit(document.querySelector('main form'), 'Submit treasury report')
    assert.equal(report().status, 'Submitted')
    assert.equal(report().figures.receipts, 1095)
    assert.equal(report().figures.expenses, 275)
    assert.equal(report().figures.balance, 820)
    await click(button('Preview District Treasury Officer'))
    assert.equal(getDemoState().session.role, 'district-treasury')
    assert.equal(document.querySelector('h1').textContent, 'Treasury report review')
    assert.ok(document.querySelector('main').textContent.includes('1,095.00'))
    assert.ok(!document.querySelector('main').textContent.includes('Sample Member 001'))
    await fill('District review note', 'Please clarify the sample offering breakdown.')
    await click(button('Request correction'))
    assert.equal(report().status, 'Correction requested')
    await click(button('Preview Local Church Treasurer'))
    assert.ok(document.querySelector('main').textContent.includes('Please clarify the sample offering breakdown.'))
    await fill('Response to district review note', 'The total combines the listed sample receipts.')
    await fill('Treasury summary', 'Updated Cedar Grove sample treasury report.')
    await submit(document.querySelector('main form'), 'Resubmit treasury report')
    assert.equal(report().status, 'Resubmitted')
    await click(button('Preview District Treasury Officer'))
    await click(link('/cdsdac/treasury-inbox'))
    assert.ok(document.querySelector('main').textContent.includes('Resubmitted'))
    await click(link('/cdsdac/treasury-summaries'))
    assert.ok(document.querySelector('main').textContent.includes('1,095.00'))
    await click(link('/cdsdac/consolidated-reports'))
    assert.ok(document.querySelector('main').textContent.includes('2,595.00'))
    assert.ok(document.querySelector('main').textContent.includes('605.00'))
    assert.ok(document.querySelector('main').textContent.includes('1,990.00'))
    assert.ok(document.querySelector('main').textContent.includes('Shared report history') || document.querySelector('main').textContent.includes('Consolidated'))
    assert.ok(!document.querySelector('main').textContent.includes('Sample Member 001'))
    await select('select[aria-label="Reporting period"]', '2026-11')
    await click(link('/cdsdac/treasury-summaries'))
    assert.ok(document.querySelector('main').textContent.includes('2026'))
    assert.ok(!document.querySelector('main').textContent.includes('2,595.00'))
    await act(async () => root.unmount())
    console.log('Treasury DOM checks passed: local period-scoped giving, expenses and documents, shared submit/correction/resubmit workflow, private giving details and matching district/consolidated totals.')
  } finally { if (root) await act(async () => root.unmount()); dom.window.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
