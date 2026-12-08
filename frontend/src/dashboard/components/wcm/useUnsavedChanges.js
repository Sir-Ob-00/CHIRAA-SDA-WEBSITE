import { useEffect } from 'react'

export function useUnsavedChanges(dirty) {
  useEffect(() => {
    if (!dirty) return
    const warn = event => { event.preventDefault(); event.returnValue = '' }
    const onNavigate = event => {
      const anchor = event.target.closest?.('a[href]')
      if (!anchor || anchor.target === '_blank' || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = new URL(anchor.href)
      if (target.pathname === window.location.pathname) return
      if (!window.confirm('Leave this editor and discard unsaved changes?')) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', onNavigate, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      document.removeEventListener('click', onNavigate, true)
    }
  }, [dirty])
}
