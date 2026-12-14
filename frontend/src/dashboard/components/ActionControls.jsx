import { Children, createContext, isValidElement, useCallback, useContext, useId, useRef, useState } from 'react'

const FormActionContext = createContext(null)

function textContent(children) {
  return Children.toArray(children).map(child => isValidElement(child) ? textContent(child.props.children) : String(child)).join(' ')
}

function pendingLabel(label) {
  if (/sign.*out/i.test(label)) return 'Signing out…'
  if (/sign.*in/i.test(label)) return 'Signing in…'
  if (/resubmit/i.test(label)) return 'Resubmitting…'
  if (/submit/i.test(label)) return 'Submitting…'
  if (/save|record/i.test(label)) return 'Saving…'
  if (/delete|remove/i.test(label)) return 'Deleting…'
  if (/revoke/i.test(label)) return 'Revoking…'
  if (/grant|assign/i.test(label)) return 'Updating access…'
  if (/approve/i.test(label)) return 'Approving…'
  if (/retry|preview|load/i.test(label)) return 'Loading…'
  return 'Updating…'
}

export function ActionForm({ onSubmit, children, ...props }) {
  const locked = useRef(false)
  const [pending, setPending] = useState(false)
  const [submitter, setSubmitter] = useState(null)
  const [error, setError] = useState('')
  const submit = async event => {
    if (locked.current) { event.preventDefault(); return }
    locked.current = true
    setError('')
    const button = event.nativeEvent.submitter || event.currentTarget.querySelector('button:not([type="button"]):not([type="reset"]):not(:disabled)')
    try {
      const result = onSubmit?.(event)
      if (result && typeof result.then === 'function') {
        setSubmitter(button)
        setPending(true)
        await result
      }
    } catch (cause) { setError(cause.message || 'Unable to complete this action. Please try again.') }
    finally { locked.current = false; setPending(false); setSubmitter(null) }
  }
  return <FormActionContext.Provider value={{ pending, submitter }}>
    <form {...props} onSubmit={submit} aria-busy={pending || undefined}>
      {children}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </form>
  </FormActionContext.Provider>
}

export function ActionButton({ onClick, disabled, children, busyLabel, ref: forwardedRef, ...props }) {
  const form = useContext(FormActionContext)
  const buttonRef = useRef(null)
  const attachRef = useCallback(node => {
    buttonRef.current = node
    if (typeof forwardedRef === 'function') forwardedRef(node)
    else if (forwardedRef) forwardedRef.current = node
  }, [forwardedRef])
  const locked = useRef(false)
  const errorId = useId()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const submitting = form?.pending && form.submitter === buttonRef.current
  const busy = pending || submitting
  const click = async event => {
    if (locked.current || form?.pending) { event.preventDefault(); return }
    if (!onClick) return
    locked.current = true
    setError('')
    try {
      const result = onClick(event)
      if (result && typeof result.then === 'function') {
        setPending(true)
        await result
      }
    } catch (cause) { setError(cause.message || 'Unable to complete this action. Please try again.') }
    finally { locked.current = false; setPending(false) }
  }
  return <>
    <button {...props} ref={attachRef} onClick={click} disabled={disabled || pending || form?.pending} aria-busy={busy || undefined} aria-describedby={error ? errorId : props['aria-describedby']}>
      {busy ? <><span aria-hidden="true" className="mr-2 inline-block h-4 w-4 shrink-0 rounded-full border-2 border-current border-r-transparent align-middle motion-safe:animate-spin" />{busyLabel || pendingLabel(textContent(children) || props['aria-label'] || props.title || '')}</> : children}
    </button>
    {error && <span id={errorId} role="alert" className="block text-sm text-red-700">{error}</span>}
  </>
}
