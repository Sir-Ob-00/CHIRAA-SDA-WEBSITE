import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiData, apiRequest } from '../../api/client'

/* eslint-disable react-refresh/only-export-components */
const AuthContext = createContext(null)

function toCamel(value) {
  if (Array.isArray(value)) return value.map(toCamel)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    toCamel(item),
  ]))
}

async function loadAccount() {
  const [officer, assignments, capabilities, context] = await Promise.all([
    apiData('/me'),
    apiData('/me/assignments'),
    apiData('/me/capabilities'),
    apiData('/me/context'),
  ])
  return {
    officer: toCamel(officer),
    assignments: toCamel(assignments || []),
    capabilities: toCamel(capabilities || {}),
    context: toCamel(context || {}),
  }
}

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setStatus('loading')
    setError('')
    try {
      await apiData('/auth/session')
      const current = await loadAccount()
      setAccount(current)
      setStatus('authenticated')
      return current
    } catch (cause) {
      if (cause.status === 401) {
        setAccount(null)
        setStatus('unauthenticated')
        return null
      }
      setError(cause.message)
      setStatus('error')
      throw cause
    }
  }, [])

  useEffect(() => {
    refresh().catch(() => {})
  }, [refresh])

  const login = useCallback(async credentials => {
    setError('')
    await apiRequest('/auth/login', { method: 'POST', body: credentials })
    const current = await loadAccount()
    setAccount(current)
    setStatus('authenticated')
    return current
  }, [])

  const logout = useCallback(async () => {
    await apiRequest('/auth/logout', { method: 'POST' })
    setAccount(null)
    setStatus('unauthenticated')
  }, [])

  const updateProfile = useCallback(async name => {
    await apiRequest('/me', { method: 'PATCH', body: { name } })
    const current = await loadAccount()
    setAccount(current)
    return current
  }, [])

  const updateContext = useCallback(async (assignmentId, periodId) => {
    await apiRequest('/me/context', {
      method: 'PATCH',
      body: { assignmentId, periodId: periodId || undefined },
    })
    const current = await loadAccount()
    setAccount(current)
    return current
  }, [])

  const selectAssignment = useCallback(async assignmentId => {
    const assignment = account?.assignments.find(item => item.id === assignmentId)
    if (!assignment) throw new Error('Choose an assignment associated with your account.')
    return updateContext(assignmentId, account.context.periodId || undefined)
  }, [account, updateContext])

  const selectPeriod = useCallback(async periodId => {
    const assignmentId = account?.context.assignmentId || account?.assignments[0]?.id
    if (!assignmentId) throw new Error('Your account has no active assignment.')
    return updateContext(assignmentId, periodId)
  }, [account, updateContext])

  const value = useMemo(() => ({
    account, status, error, refresh, login, logout, updateProfile, selectAssignment, selectPeriod, updateContext,
    assignment: account?.assignments.find(item => item.id === account.context.assignmentId) || account?.assignments[0] || null,
  }), [account, status, error, refresh, login, logout, updateProfile, selectAssignment, selectPeriod, updateContext])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider.')
  return value
}
