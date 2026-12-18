import './Login.css'
import { ActionButton, ActionForm } from '../components/ActionControls'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import ChurchLogo from '../../components/ChurchLogo'
import { CHURCH_NAME } from '../../config/church'
import { useAuth } from '../auth/AuthContext'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { resolveStaticImage } from '../../content/staticImages'

export default function Login() {
  const navigate = useNavigate()
  const [params]=useSearchParams()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword,setShowPassword]=useState(false)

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

  return <main className="login-screen">
    <div className="login-shell grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white bg-white shadow-[0_24px_90px_-30px_rgba(15,35,65,0.35)] lg:grid-cols-[1.05fr_1fr]">
      <aside className="login-welcome relative hidden overflow-hidden bg-[#102c4d] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-12" aria-label="Church welcome">
        <img src={resolveStaticImage('/images/anniversary_2.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30"/>
        <div className="absolute inset-0 bg-gradient-to-b from-[#102c4d]/90 via-[#102c4d]/65 to-[#071b32]"/>
        <div className="relative flex items-center gap-4"><ChurchLogo variant="white" className="h-16 w-16 object-contain"/><div><p className="text-lg font-semibold tracking-tight">{CHURCH_NAME}</p><p className="mt-1 text-xs tracking-[0.12em] text-blue-100">SEVENTH-DAY ADVENTIST CHURCH</p></div></div>
        <div className="relative py-16"><span className="mb-7 block h-1 w-12 rounded-full bg-[#d9b46d]"/><p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#e5c88e]">Serving together in faith</p><h2 className="max-w-sm text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">One district.<br/>One mission.</h2><p className="mt-6 max-w-sm text-base leading-7 text-blue-100">A shared space to care for our congregations, coordinate ministries and support the work of the church.</p></div>
        <div className="relative flex items-center justify-between border-t border-white/20 pt-6 text-xs text-blue-100"><span>Chiraa, Ghana</span><Link to="/" className="inline-flex items-center gap-2 rounded-md py-2 font-semibold text-white hover:text-[#e5c88e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Visit our website<ArrowRight size={15}/></Link></div>
      </aside>
      <section className="login-panel">
        <Link to="/" className="login-back inline-flex w-fit items-center gap-2 rounded-md text-xs font-semibold text-slate-500 hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-800"><ArrowLeft size={15}/>Back to website</Link>
        <header className="login-heading"><ChurchLogo className="login-mark object-contain"/><p className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-800">Church administration</p><h1 className="text-3xl font-semibold tracking-tight text-[#102c4d] sm:text-4xl">Welcome back</h1></header>
        <ActionForm className="login-form" onSubmit={submit}>
          {params.get('passwordChanged')==='true'&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">Password changed successfully. Sign in with your new password.</p>}
          {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
          <div className="login-triangle relative mx-auto w-full max-w-lg" aria-label="Sign-in form">
            <svg aria-hidden="true" focusable="false" viewBox="0 0 600 560" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_12px_20px_rgba(16,44,77,0.22)]">
              <defs><linearGradient id="login-triangle-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#1c426c"/><stop offset="48%" stopColor="#153657"/><stop offset="100%" stopColor="#0b2039"/></linearGradient><linearGradient id="login-triangle-glass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="white" stopOpacity="0.3"/><stop offset="100%" stopColor="white" stopOpacity="0"/></linearGradient><clipPath id="login-triangle-clip"><path d="M100 12 H500 C566 12 604 80 570 138 L370 490 C338 548 262 548 230 490 L30 138 C-4 80 34 12 100 12 Z"/></clipPath></defs>
              <path d="M100 12 H500 C566 12 604 80 570 138 L370 490 C338 548 262 548 230 490 L30 138 C-4 80 34 12 100 12 Z" fill="url(#login-triangle-fill)" stroke="#d9b46d" strokeWidth="2.5"/>
              <path d="M0 0 H445 L125 560 H0 Z" fill="url(#login-triangle-glass)" clipPath="url(#login-triangle-clip)"/>
            </svg>
            <div className="login-triangle-controls">
              <label className="block"><span className="sr-only">Email address</span><span className="relative block"><span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center rounded-l-xl border-r border-slate-200 bg-white sm:w-12"><Mail size={19} aria-hidden="true" className="text-[#102c4d]"/></span><input required autoComplete="username" type="email" placeholder="Email address" value={email} onChange={event=>setEmail(event.target.value)} disabled={submitting} className="h-12 w-full rounded-xl border border-white/50 bg-[#f5f3ed] pl-14 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#153657] disabled:opacity-60 sm:h-14 sm:pl-16"/></span></label>
              <div className="relative"><label htmlFor="login-password" className="sr-only">Password</label><span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center rounded-l-xl border-r border-slate-200 bg-white sm:w-12"><LockKeyhole size={19} aria-hidden="true" className="text-[#102c4d]"/></span><input id="login-password" required autoComplete="current-password" type={showPassword?'text':'password'} placeholder="Password" value={password} onChange={event=>setPassword(event.target.value)} disabled={submitting} className="h-12 w-full rounded-xl border border-white/50 bg-[#f5f3ed] pl-14 pr-10 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#153657] disabled:opacity-60 sm:h-14 sm:pl-16"/><button type="button" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 hover:text-blue-950 focus-visible:outline-2 focus-visible:outline-blue-800">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div>
              <div className="text-center"><Link to="/cdsdac/reset-password" className="rounded text-xs font-medium text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Forgot password?</Link></div>
              <div className="flex justify-center"><ActionButton disabled={submitting} busyLabel="Signing in…" className="inline-flex min-h-12 w-[62%] cursor-pointer items-center justify-center rounded-2xl bg-[#d9b46d] px-3 py-3 text-sm font-semibold text-[#102c4d] shadow-lg transition-colors hover:bg-[#e5c88e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-wait disabled:opacity-60">{submitting?'Signing in…':'Sign in'}</ActionButton></div>
            </div>
          </div>
        </ActionForm>
        <div className="login-support border-t border-slate-200"><p className="text-xs leading-6 text-slate-500">Need an account or help with access? <Link to="/contact" className="font-semibold text-blue-800 hover:underline">Contact your church administrator.</Link></p></div>
        <p className="login-motto text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">Faith · Fellowship · Service</p>
      </section>
    </div>
  </main>
}
