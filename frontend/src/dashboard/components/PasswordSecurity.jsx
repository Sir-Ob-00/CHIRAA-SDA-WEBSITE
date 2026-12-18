import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../api/client'
import { ActionButton,ActionForm } from './ActionControls'
import { demoButton,demoControl } from '../demo/demoUiUtils'

function PasswordFields({value,onChange,current=false}) {
  return <>
    {current&&<label className="block space-y-2 text-sm font-medium"><span>Current password</span><input required type="password" autoComplete="current-password" value={value.currentPassword} onChange={e=>onChange({...value,currentPassword:e.target.value})} className={demoControl}/></label>}
    <label className="block space-y-2 text-sm font-medium"><span>New password</span><input required minLength={12} maxLength={72} type="password" autoComplete="new-password" value={value.newPassword} onChange={e=>onChange({...value,newPassword:e.target.value})} className={demoControl}/></label>
    <label className="block space-y-2 text-sm font-medium"><span>Confirm new password</span><input required type="password" autoComplete="new-password" value={value.confirmPassword} onChange={e=>onChange({...value,confirmPassword:e.target.value})} className={demoControl}/></label>
    <p className="text-xs text-slate-500">Use at least 12 characters. Changing your password signs out all sessions.</p>
  </>
}

export function PasswordChange() {
  const [value,setValue]=useState({currentPassword:'',newPassword:'',confirmPassword:''})
  return <ActionForm aria-label="Change password" className="space-y-4 rounded-xl border border-slate-200 bg-white p-6" onSubmit={async event=>{
    event.preventDefault()
    if(value.newPassword!==value.confirmPassword)throw new Error('The new passwords do not match.')
    await apiRequest('/auth/change-password',{method:'POST',body:{currentPassword:value.currentPassword,newPassword:value.newPassword}})
    window.location.assign('/cdsdac/login?passwordChanged=true')
  }}><h2 className="text-lg font-bold text-slate-900">Change password</h2><PasswordFields value={value} onChange={setValue} current/><ActionButton className={demoButton} busyLabel="Changing password…">Change password</ActionButton></ActionForm>
}

export function AdminPasswordRecovery({officer,currentOfficerId}) {
  const [password,setPassword]=useState(''),[reset,setReset]=useState(null)
  if(officer.id===currentOfficerId)return null
  return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold text-slate-900">Password recovery</h2><p className="text-sm text-slate-600">After verifying the account owner, generate a one-time code and share it with them privately. The code expires in 30 minutes. It is not emailed automatically.</p><ActionForm className="space-y-4" onSubmit={async event=>{
    event.preventDefault();setReset(null)
    const result=await apiRequest(`/officers/${encodeURIComponent(officer.id)}/password-reset`,{method:'POST',body:{currentPassword:password}})
    setPassword('');setReset(result.data)
  }}><label className="block space-y-2 text-sm font-medium"><span>Your administrator password</span><input required type="password" autoComplete="current-password" className={demoControl} value={password} onChange={e=>setPassword(e.target.value)}/></label><ActionButton disabled={officer.status!=='Active'} className={demoButton} busyLabel="Generating reset code…">Generate reset code</ActionButton></ActionForm>{reset&&<div role="status" className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4"><p className="text-sm font-semibold text-emerald-900">Reset code generated. Copy it now; it is shown only here.</p><code className="block select-all break-all rounded bg-white p-3 text-sm">{reset.code}</code><p className="text-xs text-emerald-900">Expires: {new Date(reset.expiresAt).toLocaleString()}</p><p className="text-sm">The account owner can enter this code at <Link className="font-semibold underline" to="/cdsdac/reset-password">Reset password</Link>.</p><ActionButton type="button" className="text-sm font-semibold underline" onClick={()=>setReset(null)}>Hide code</ActionButton></div>}</section>
}

export function PasswordReset() {
  const [value,setValue]=useState({email:'',code:'',newPassword:'',confirmPassword:''}),[message,setMessage]=useState('')
  return <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10"><section className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 shadow-xl"><h1 className="text-2xl font-bold text-slate-900">Reset password</h1><p className="text-sm text-slate-600">Contact your system administrator to verify your identity and obtain a one-time reset code.</p>{message?<p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">{message}</p>:<ActionForm className="space-y-4" onSubmit={async event=>{
    event.preventDefault()
    if(value.newPassword!==value.confirmPassword)throw new Error('The new passwords do not match.')
    const result=await apiRequest('/auth/reset-password',{method:'POST',body:{email:value.email,code:value.code.trim(),newPassword:value.newPassword}})
    setValue({email:'',code:'',newPassword:'',confirmPassword:''});setMessage(result.data.message)
  }}><label className="block space-y-2 text-sm font-medium"><span>Account email</span><input required type="email" autoComplete="username" className={demoControl} value={value.email} onChange={e=>setValue({...value,email:e.target.value})}/></label><label className="block space-y-2 text-sm font-medium"><span>Reset code</span><input required autoComplete="off" className={demoControl} value={value.code} onChange={e=>setValue({...value,code:e.target.value})}/></label><PasswordFields value={value} onChange={setValue}/><ActionButton className={demoButton} busyLabel="Resetting password…">Reset password</ActionButton></ActionForm>}<Link className="block text-sm font-semibold text-indigo-700" to="/cdsdac/login">Back to sign in</Link></section></main>
}
