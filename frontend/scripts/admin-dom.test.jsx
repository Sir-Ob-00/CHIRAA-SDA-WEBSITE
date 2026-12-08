import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DashboardApp from '../src/dashboard/DashboardApp'
import { getDemoState } from '../src/dashboard/demo/demoStore'
import { DUAL_ROLE_OFFICER_ID } from '../src/dashboard/demo/adminModel'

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
  const field = (label, container = document) => {
    const wrapper = [...container.querySelectorAll('label')].find(item => item.firstElementChild?.textContent === label)
    assert.ok(wrapper, label)
    return wrapper.querySelector('input, select, textarea')
  }
  const fill = async (label, value, container = document) => {
    const element = field(label, container)
    await act(async () => {
      if (element.tagName === 'SELECT') { element.value = value; element.dispatchEvent(new window.Event('change', { bubbles: true })) }
      else {
        const prototype = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
        Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value)
        element.dispatchEvent(new window.Event('input', { bubbles: true }))
      }
    })
  }
  const submit = async form => { await act(async () => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))) }
  const dialog = () => { const element = document.querySelector('dialog[open]'); assert.ok(element, 'Open dialog'); return element }
  try {
    await render('/cdsdac/dashboard')
    const adminGroup = document.querySelector('section[aria-label="System Administration"]')
    assert.deepEqual([...adminGroup.querySelectorAll('a')].map(item => item.textContent), ['Overview', 'Congregations', 'Departments', 'User Accounts', 'Role Assignments', 'Audit Log', 'Settings'])
    assert.ok(document.body.textContent.includes('Recent sample activity'))
    await click(link(`/cdsdac/officers/${encodeURIComponent(DUAL_ROLE_OFFICER_ID)}`))
    assert.ok(document.body.textContent.includes('Sample Ama Mensah'))
    assert.ok(document.body.textContent.includes('District AY Leader'))
    assert.ok(document.body.textContent.includes('Local Church Clerk'))
    await click(link('/cdsdac/churches'))
    await click(button('Add sample congregation'))
    await fill('Sample congregation name', 'Sample Valley SDA', dialog())
    await fill('Directory code', 'DEMO-VALLEY', dialog())
    await fill('Sample community / location', 'Fictional Valley', dialog())
    await fill('Sample contact email (example.com)', 'valley@example.com', dialog())
    await submit(dialog().querySelector('form'))
    const congregation = getDemoState().congregations.at(-1)
    assert.equal(congregation.name, 'Sample Valley SDA')
    assert.equal(document.querySelector('h1').textContent, 'Congregation details')
    await click(button('Edit sample congregation'))
    await fill('Sample congregation name', 'Sample Valley Hope SDA', dialog())
    await submit(dialog().querySelector('form'))
    assert.ok(document.body.textContent.includes('Sample Valley Hope SDA'))
    assert.equal(getDemoState().audit[0].action, 'Congregation edited')
    await click(link('/cdsdac/users'))
    await click(button('Add sample account'))
    await fill('Fictional officer name', 'Sample Officer DOM', dialog())
    await fill('Sample email (example.com)', 'officer.dom@example.com', dialog())
    await fill('Home congregation (does not grant a role)', congregation.id, dialog())
    await submit(dialog().querySelector('form'))
    const officer = getDemoState().officers.at(-1)
    assert.equal(officer.name, 'Sample Officer DOM')
    await click(button('Assign additional role'))
    await fill('Demo role to assign', 'local-church-clerk', dialog())
    await fill('Congregation scope', congregation.id, dialog())
    assert.ok(![...dialog().querySelectorAll('label')].some(label => label.firstElementChild?.textContent === 'Department scope'))
    await submit(dialog().querySelector('form'))
    await click(button('Assign additional role'))
    assert.ok(![...dialog().querySelectorAll('label')].some(label => label.firstElementChild?.textContent === 'Congregation scope'))
    await fill('Department scope', 'ay', dialog())
    await submit(dialog().querySelector('form'))
    assert.equal(getDemoState().assignments.filter(row => row.officerId === officer.id && row.status === 'Active').length, 2)
    const ayCard = [...document.querySelectorAll('article')].find(item => item.querySelector('h3')?.textContent === 'District AY Leader')
    await click(button('Revoke sample role', ayCard))
    await fill('Sample revocation reason', 'Sample term completed.', ayCard)
    await submit(ayCard.querySelector('form'))
    const officerAssignments = getDemoState().assignments.filter(row => row.officerId === officer.id)
    assert.equal(officerAssignments.find(row => row.role === 'local-church-clerk').status, 'Active')
    assert.equal(officerAssignments.find(row => row.role === 'district-department-leader').status, 'Revoked')
    const auditLink = [...document.querySelectorAll('a')].find(item => item.textContent === 'View officer audit entries')
    await click(auditLink)
    assert.equal(document.querySelector('h1').textContent, 'Audit Log')
    assert.deepEqual(getDemoState().audit.filter(row => row.entityId === officer.id).map(row => row.action), ['Role revoked', 'Role assigned', 'Role assigned', 'Sample account added'])
    assert.ok(document.body.textContent.includes('Sample term completed.'))
    await click(link(`/cdsdac/officers/${encodeURIComponent(officer.id)}`))
    await click(button('Edit sample account'))
    await fill('Sample account status', 'Suspended', dialog())
    await submit(dialog().querySelector('form'))
    assert.ok(button('Assign additional role').disabled)
    const count = getDemoState().audit.length
    await act(async () => root.unmount())
    await render(`/cdsdac/officers/${encodeURIComponent(officer.id)}`)
    assert.ok(document.body.textContent.includes('Sample Officer DOM'))
    assert.ok(document.body.textContent.includes('Revoked'))
    assert.equal(getDemoState().audit.length, count, 'Refreshing must not create duplicate audit entries')
    await click(link('/cdsdac/departments'))
    await click(link('/cdsdac/departments/ay'))
    assert.ok(document.body.textContent.includes('Sample Ama Mensah'))
    await click(link('/cdsdac/settings'))
    await fill('District label in demo assignments', 'Sample District DOM')
    await submit(document.querySelector('main form'))
    assert.equal(getDemoState().audit[0].action, 'Demo settings edited')
    assert.equal(document.querySelectorAll('main').length, 1)
    console.log('Administrator DOM checks passed: directory edits, scoped second-role assignment, independent revocation, sample accounts, audit entries, settings and refreshed detail routes.')
  } finally {
    if (root) await act(async () => root.unmount())
    dom.window.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
