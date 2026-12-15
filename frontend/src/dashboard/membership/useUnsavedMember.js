import { useEffect } from 'react'

export default function useUnsavedMember(dirty) {
  useEffect(()=>{
    if(!dirty)return
    const unload=event=>{event.preventDefault();event.returnValue=''}
    const navigate=event=>{
      const anchor=event.target.closest?.('a[href]')
      if(!anchor || anchor.target==='_blank' || anchor.hasAttribute('download') || anchor.getAttribute('href')?.startsWith('#'))return
      const target=new URL(anchor.href,window.location.href)
      if(target.pathname===window.location.pathname&&target.search===window.location.search)return
      if(!window.confirm('You have unsaved membership changes. Leave without saving?')){event.preventDefault();event.stopPropagation()}
    }
    window.addEventListener('beforeunload',unload)
    document.addEventListener('click',navigate,true)
    return ()=>{window.removeEventListener('beforeunload',unload);document.removeEventListener('click',navigate,true)}
  },[dirty])
}
