import ChurchLogo from './ChurchLogo'
import { CHURCH_NAME } from '../config/church'

export default function LoadingState({ fullScreen = false, title = 'Preparing your workspace', description = 'Getting everything ready for you.' }) {
  return <div role="status" aria-live="polite" aria-busy="true" className={fullScreen ? 'fixed inset-0 flex items-center justify-center overflow-y-auto bg-slate-50 p-6 font-sans' : 'mx-auto w-full max-w-7xl p-4 sm:p-8'}>
    <div className={fullScreen ? 'w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-indigo-950/5 sm:p-10' : 'rounded-2xl border border-slate-200 bg-white p-6 sm:p-8'}>
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 p-3"><ChurchLogo className="h-full w-full object-contain" /></div>
        <div><p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">{CHURCH_NAME}</p><h1 className="mt-1 text-xl font-bold text-slate-900">{title}</h1></div>
      </div>
      <p className="mt-5 text-sm leading-relaxed text-slate-500">{description}</p>
      <div aria-hidden="true" className="mt-6 space-y-4 motion-safe:animate-pulse">
        <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map(index => <div key={index} className="h-16 rounded-xl bg-indigo-50" />)}</div>
        <div className="space-y-3 rounded-xl border border-slate-100 p-4"><div className="h-2.5 w-2/3 rounded-full bg-slate-200" /><div className="h-2.5 w-full rounded-full bg-slate-100" /><div className="h-2.5 w-4/5 rounded-full bg-slate-100" /></div>
      </div>
      <div aria-hidden="true" className="mt-6 flex items-center gap-2 text-xs font-medium text-indigo-600"><span className="h-3.5 w-3.5 rounded-full border-2 border-indigo-100 border-t-indigo-600 motion-safe:animate-spin" />Please wait a moment</div>
    </div>
  </div>
}
