import assert from 'node:assert/strict'
import React, { act, createRef } from 'react'
import { JSDOM } from 'jsdom'
import { ActionButton, ActionForm } from '../src/dashboard/components/ActionControls'

async function main() {
  const dom = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true })
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true })
  const { createRoot } = await import('react-dom/client')
  const root = createRoot(document.getElementById('root'))
  const deferred = () => {
    let resolve, reject
    const promise = new Promise((yes, no) => { resolve = yes; reject = no })
    return { promise, resolve, reject }
  }
  const click = element => element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }))
  try {
    let calls = 0
    let task = deferred()
    const ref = createRef()
    await act(async () => root.render(<ActionButton ref={ref} onClick={() => { calls++; return task.promise }}>Save congregation</ActionButton>))
    const button = document.querySelector('button')
    assert.equal(ref.current, button, 'Forwarded refs still identify the native button')
    await act(async () => { click(button); click(button) })
    assert.equal(calls, 1, 'Repeated clicks send one request')
    assert.equal(button.disabled, true)
    assert.equal(button.getAttribute('aria-busy'), 'true')
    assert.match(button.textContent, /Saving/)
    await act(async () => task.resolve())
    assert.equal(button.disabled, false)
    assert.equal(button.textContent, 'Save congregation')

    task = deferred()
    await act(async () => click(button))
    await act(async () => task.reject(new Error('Connection interrupted. Please retry.')))
    assert.equal(button.disabled, false, 'Failed actions can be retried')
    assert.match(document.querySelector('[role="alert"]').textContent, /Connection interrupted/)

    task = deferred()
    let submissions = 0
    let submittedValue
    await act(async () => root.render(<ActionForm onSubmit={event => {
      event.preventDefault()
      submissions++
      submittedValue = event.nativeEvent.submitter?.value
      return task.promise
    }}>
      <ActionButton value="draft">Save draft</ActionButton>
      <ActionButton value="submit">Submit report</ActionButton>
      <ActionButton type="button">Cancel</ActionButton>
    </ActionForm>))
    const form = document.querySelector('form')
    const buttons = [...document.querySelectorAll('button')]
    await act(async () => {
      form.dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: buttons[1] }))
      form.dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: buttons[0] }))
    })
    assert.equal(submissions, 1, 'A second submit cannot race the first')
    assert.equal(submittedValue, 'submit', 'Draft and submit actions retain their values')
    assert.ok(buttons.every(item => item.disabled), 'Form actions are locked until completion')
    assert.match(buttons[1].textContent, /Submitting/)
    assert.equal(buttons[0].textContent, 'Save draft', 'Only the selected action shows progress')
    await act(async () => task.resolve())
    assert.ok(buttons.every(item => !item.disabled))

    task = deferred()
    await act(async () => form.dispatchEvent(new window.SubmitEvent('submit', { bubbles: true, cancelable: true })))
    assert.match(buttons[0].textContent, /Saving/, 'Submission without a submitter still shows progress')
    await act(async () => task.reject(new Error('The report could not be saved.')))
    assert.ok(buttons.every(item => !item.disabled), 'Failed form submissions unlock every action')
    assert.match(form.querySelector('[role="alert"]').textContent, /could not be saved/)

    let opened = false
    await act(async () => root.render(<ActionButton onClick={() => { opened = true }}>Open dialog</ActionButton>))
    await act(async () => click(document.querySelector('button')))
    assert.equal(opened, true)
    assert.equal(document.querySelector('button').getAttribute('aria-busy'), null, 'Immediate actions do not show fake loading')
    console.log('Action controls passed: duplicate protection, saving/submitting feedback, failure recovery, refs and immediate actions.')
  } finally {
    await act(async () => root.unmount())
    dom.window.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
