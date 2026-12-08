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
  const dialog = () => { const element = document.querySelector('dialog[open]'); assert.ok(element); return element }
  const reportId = 'clerk-cedar-2026-q4'
  const report = () => getDemoState().clerkReports.find(row => row.id === reportId)
  const noMemberDetails = () => { for (const member of getDemoState().members) assert.ok(!document.querySelector('main').textContent.includes(member.name), 'District views must not list individual members') }
  try {
    await render('/cdsdac/dashboard')
    await select('select[title="Demo role"]', 'local-church-clerk')
    assert.ok(document.querySelector('select[aria-label="Reporting quarter"]'))
    assert.deepEqual([...document.querySelectorAll('section[aria-label="Local Church Operations"] a')].map(item => item.textContent), ['Overview', 'Members', 'Baptisms', 'Membership Transfers', 'Attendance', 'Clerk Reports'])
    await click(link('/cdsdac/members'))
    assert.ok(!document.querySelector('main').textContent.includes('Demo Member 005'))
    await click(link('/cdsdac/members/m1'))
    assert.ok(document.body.textContent.includes('2026-10-10'))
    await click(link('/cdsdac/members'))
    await click(button('Add sample member'))
    await fill('Sample member name', 'Sample New Cedar Member', dialog())
    await fill('Sample email (optional)', 'cedar.new@example.com', dialog())
    await submit(dialog().querySelector('form'))
    const member = getDemoState().members.at(-1)
    assert.equal(member.churchId, 'cedar')
    await click(link('/cdsdac/baptisms'))
    await click(button('Record sample baptism'))
    await fill('Sample member', member.id, dialog())
    await fill('Baptism date', '2026-12-07', dialog())
    await submit(dialog().querySelector('form'))
    assert.ok(document.querySelector('main').textContent.includes('Sample New Cedar Member'))
    await click(link('/cdsdac/attendance'))
    await click(button('Record sample attendance'))
    await fill('Service', 'Midweek', dialog())
    await fill('Adults', '10', dialog())
    await fill('Children', '2', dialog())
    await fill('Visitors', '1', dialog())
    await submit(dialog().querySelector('form'))
    assert.equal(getDemoState().attendance.at(-1).adults, 10)
    await click(link('/cdsdac/transfers'))
    await select('select[aria-label="Filter transfer direction"]', 'Incoming')
    assert.ok(document.querySelector('main').textContent.includes('Sample Incoming Member'))
    await select('select[aria-label="Filter transfer direction"]', 'Outgoing')
    assert.ok(document.querySelector('main').textContent.includes('Demo Member 002'))
    assert.ok(!document.querySelector('main').textContent.includes('Sample Incoming Member'))
    await click(link('/cdsdac/clerk-reports'))
    await click(link(`/cdsdac/clerk-reports/${reportId}`))
    await click(button('Refresh figures from local records'))
    await fill('Quarterly summary', 'Sample Q4 membership and attendance summary.')
    await submit(document.querySelector('main form'), 'Submit quarterly report')
    assert.equal(report().status, 'Submitted')
    assert.equal(report().figures.registeredMembers, 5)
    assert.equal(report().figures.baptisms, 2)
    await click(button('Preview District Clerk'))
    assert.equal(getDemoState().session.role, 'district-clerk')
    assert.equal(document.querySelector('h1').textContent, 'Quarterly report review')
    await fill('District correction or receipt note', 'Please explain the additional recorded attendance service.')
    await click(button('Request correction'))
    assert.equal(report().status, 'Correction requested')
    await click(button('Preview Local Church Clerk'))
    assert.equal(getDemoState().session.role, 'local-church-clerk')
    assert.ok(document.querySelector('main').textContent.includes('Please explain the additional recorded attendance service.'))
    await fill('Response to the correction note', 'The additional record is a separate sample midweek service.')
    await fill('Quarterly summary', 'Private revised local draft, not yet submitted.')
    await submit(document.querySelector('main form'), 'Save quarterly draft')
    await click(button('Preview District Clerk'))
    assert.ok(!document.querySelector('main').textContent.includes('Private revised local draft, not yet submitted.'))
    assert.ok(!document.querySelector('main').textContent.includes('The additional record is a separate sample midweek service.'))
    await click(button('Preview Local Church Clerk'))
    await submit(document.querySelector('main form'), 'Resubmit quarterly report')
    assert.equal(report().status, 'Resubmitted')
    assert.equal(report().submissionCount, 2)
    await click(button('Preview District Clerk'))
    assert.ok(document.querySelector('main').textContent.includes('The additional record is a separate sample midweek service.'))
    await click(link('/cdsdac/clerk-inbox'))
    assert.ok(document.querySelector('main').textContent.includes('Resubmitted'))
    noMemberDetails()
    await click(link(`/cdsdac/clerk-inbox/${reportId}`))
    await click(button('Mark report received'))
    assert.equal(report().status, 'Received')
    await click(link('/cdsdac/district-reports'))
    await click(button('Preview compiled district report'))
    assert.ok(document.querySelector('[aria-label="Compiled district report preview"]'))
    assert.ok(document.querySelector('main').textContent.includes('2 / 3'))
    noMemberDetails()
    await click(link('/cdsdac/membership-statistics'))
    assert.ok(document.querySelector('main').textContent.includes('Baptisms'))
    noMemberDetails()
    await click(link('/cdsdac/transfer-tracker'))
    assert.ok(document.querySelector('main').textContent.includes('Read-only district register'))
    assert.ok(!document.querySelector('main button'))
    noMemberDetails()
    await select('select[title="Demo role"]', 'local-church-clerk')
    const churchSelect = [...document.querySelectorAll('select')].find(element => element.id.endsWith('-church'))
    await select(`[id="${churchSelect.id}"]`, 'river')
    await click(link('/cdsdac/members'))
    assert.ok(!document.querySelector('main').textContent.includes('Sample New Cedar Member'))
    await act(async () => root.unmount())
    await render('/cdsdac/members/m1')
    assert.ok(document.querySelector('main').textContent.includes('unavailable in your selected congregation'))
    const newChurchSelect = [...document.querySelectorAll('select')].find(element => element.id.endsWith('-church'))
    await select(`[id="${newChurchSelect.id}"]`, 'cedar')
    await act(async () => root.unmount())
    await render(`/cdsdac/clerk-reports/${reportId}`)
    assert.equal(report().status, 'Received')
    assert.ok(document.querySelector('main').textContent.includes('Quarterly report resubmitted'))
    assert.ok(document.querySelector('main').textContent.includes('Please explain the additional recorded attendance service.'))
    assert.equal(document.querySelectorAll('main').length, 1)
    console.log('Clerk DOM checks passed: congregation-scoped records and forms, complete role-switch submit/correct/resubmit scenario, private drafts, district aggregate views, compiled preview, read-only transfer tracker and refreshed report history.')
  } finally { if (root) await act(async () => root.unmount()); dom.window.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
