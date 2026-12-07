import { Link, useNavigate } from 'react-router-dom'
import ChurchLogo from '../../components/ChurchLogo'
import { CHURCH_NAME } from '../../config/church'
import DemoRoleSwitcher from '../components/DemoRoleSwitcher'

export default function Login() {
  const navigate = useNavigate()
  return <section className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10"><div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl"><header className="px-8 py-8 text-center"><ChurchLogo className="mx-auto mb-4 h-20 w-20 object-contain" /><h1 className="text-2xl font-bold text-slate-900">{CHURCH_NAME}</h1><p className="mt-2 text-sm text-slate-500">Church administration · frontend demo</p></header><div className="mx-6 rounded-xl bg-indigo-800"><DemoRoleSwitcher /></div><div className="space-y-5 px-8 py-6"><p className="text-sm leading-relaxed text-slate-500">Choose a demo role to preview its dashboard. No credentials are required. All operational records are fictional.</p><button onClick={() => navigate('/cdsdac/dashboard')} className="w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">Enter demo</button><Link to="/" className="block text-center text-sm font-medium text-indigo-600">Return to public website</Link></div></div></section>
}
