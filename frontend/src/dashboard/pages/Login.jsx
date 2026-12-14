import { ActionButton, ActionForm } from '../components/ActionControls'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ChurchLogo from '../../components/ChurchLogo'
import { CHURCH_NAME } from '../../config/church'
import { useAuth } from '../auth/AuthContext'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async event => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const account = await login({ email, password })
      if (!account.assignments.length) {
        setError('Your account has no active role assignment. Contact a system administrator.')
        return
      }
      navigate('/cdsdac/dashboard', { replace: true })
    } catch (cause) {
      setError(cause.message)
    } finally {
      setSubmitting(false)
    }
  }

  return <section className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
    <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
      <header className="px-8 py-8 text-center">
        <ChurchLogo className="mx-auto mb-4 h-20 w-20 object-contain" />
        <h1 className="text-2xl font-bold text-slate-900">{CHURCH_NAME}</h1>
        <p className="mt-2 text-sm text-slate-500">Church administration</p>
      </header>
      <ActionForm className="space-y-5 px-8 py-6" onSubmit={submit}>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <label className="block text-sm font-medium text-slate-700">
          Email
          <input required autoComplete="username" type="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Password
          <input required autoComplete="current-password" type="password" value={password} onChange={event => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        </label>
        <ActionButton disabled={submitting} className="w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
          {submitting ? 'Signing in…' : 'Sign in'}
        </ActionButton>
        <Link to="/" className="block text-center text-sm font-medium text-indigo-600">Return to public website</Link>
      </ActionForm>
    </div>
  </section>
}
