import assert from 'node:assert/strict'
import React,{act} from 'react'
import { JSDOM } from 'jsdom'
import { MemoryRouter } from 'react-router-dom'
import { PasswordReset,AdminPasswordRecovery,PasswordChange } from '../src/dashboard/components/PasswordSecurity'
import Login from '../src/dashboard/pages/Login'
import { AuthProvider } from '../src/dashboard/auth/AuthContext'

async function main(){

const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost:5173',pretendToBeVisual:true})
Object.assign(globalThis,{window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,Event:dom.window.Event,IS_REACT_ACT_ENVIRONMENT:true})
const {createRoot}=await import('react-dom/client')
const root=createRoot(document.getElementById('root'))
let calls=[]
globalThis.fetch=async(path,options)=>{calls.push({path,body:JSON.parse(options.body)});return {ok:true,status:200,headers:{get:()=>null},json:async()=>({data:path.endsWith('/password-reset')?{code:'a'.repeat(64),expiresAt:'2099-01-01T00:00:00Z'}:{message:'Password reset successfully. Sign in with your new password.'}})}}
const render=async(component)=>act(async()=>root.render(<MemoryRouter>{component}</MemoryRouter>))
const fill=async(label,value)=>act(async()=>{
  const input=[...document.querySelectorAll('label')].find(item=>item.textContent.trim()===label)?.querySelector('input')
  assert.ok(input,label)
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,value)
  input.dispatchEvent(new window.Event('input',{bubbles:true}))
})
const submit=async()=>act(async()=>document.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})))
try {
  await render(<PasswordReset/>)
  await fill('Account email','synthetic@example.test');await fill('Reset code','a'.repeat(64))
  await fill('New password','Synthetic-password-123');await fill('Confirm new password','Mismatch-password')
  await submit();assert.equal(calls.length,0);assert.match(document.body.textContent,/passwords do not match/)
  await fill('Confirm new password','Synthetic-password-123');await submit()
  assert.equal(calls[0].path,'/api/v1/auth/reset-password')
  assert.match(document.body.textContent,/Password reset successfully/)
  assert.equal(document.querySelectorAll('input[type="password"]').length,0)
  await render(<AdminPasswordRecovery officer={{id:'target',status:'Active'}} currentOfficerId="admin"/>)
  await fill('Your administrator password','Synthetic-password-123');await submit()
  assert.equal(calls[1].path,'/api/v1/officers/target/password-reset')
  assert.equal(document.querySelector('code').textContent,'a'.repeat(64))
  assert.equal(document.querySelector('input[type="password"]').value,'')
  await act(async()=>[...document.querySelectorAll('button')].find(button=>button.textContent==='Hide code').click())
  assert.equal(document.querySelector('code'),null)
  await render(<PasswordChange/>)
  await fill('Current password','Synthetic-password-123');await fill('New password','Changed-password-123');await fill('Confirm new password','Mismatch-password')
  await submit();assert.equal(calls.length,2);assert.match(document.body.textContent,/passwords do not match/)
  globalThis.fetch=async()=>({ok:false,status:401,headers:{get:()=>null},json:async()=>({error:{message:'Invalid email or password.'}})})
  await render(<AuthProvider><Login/></AuthProvider>)
  assert.equal(document.querySelector('h1').textContent,'Welcome back')
  assert.ok(document.querySelector('a[href="/cdsdac/reset-password"]'))
  await fill('Email address','synthetic@example.test')
  await act(async()=>{
    const input=document.getElementById('login-password')
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(input,'Synthetic-password-123')
    input.dispatchEvent(new window.Event('input',{bubbles:true}))
  })
  await act(async()=>document.querySelector('[aria-label="Show password"]').click())
  assert.equal(document.getElementById('login-password').type,'text')
  await act(async()=>document.querySelector('[aria-label="Hide password"]').click())
  assert.equal(document.getElementById('login-password').type,'password')
  await submit()
  assert.match(document.querySelector('[role="alert"]').textContent,/Invalid email or password/)
  assert.equal(document.querySelector('input[type="email"]').value,'synthetic@example.test')
  console.log('Password and login UI checks passed: reset flow, confirmation validation, code hiding, login errors, preserved input and password visibility toggle.')
} finally {await act(async()=>root.unmount());dom.window.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
