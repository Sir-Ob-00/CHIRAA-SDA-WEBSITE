import { useEffect, useRef, useState } from 'react'
import { Expand, RotateCw, Scan, ZoomIn, ZoomOut } from 'lucide-react'
import { ActionButton } from '../components/ActionControls'
import { DemoNotice } from '../components/DemoUi'
import { documentBlob, memberRequest } from './memberApi'

export default function DocumentViewer({documentId,highlight}) {
  const container=useRef(null)
  const [metadata,setMetadata]=useState(null),[page,setPage]=useState(1),[url,setUrl]=useState(''),[zoom,setZoom]=useState(1),[rotation,setRotation]=useState(0),[error,setError]=useState(''),[loading,setLoading]=useState(true)
  useEffect(()=>{
    const controller=new AbortController();setError('');setMetadata(null);setPage(1)
    memberRequest(`/documents/${documentId}/metadata`,{signal:controller.signal}).then(result=>setMetadata(result.data)).catch(cause=>{if(cause.name!=='AbortError')setError(cause.message)})
    return()=>controller.abort()
  },[documentId])
  useEffect(()=>{
    const controller=new AbortController();let objectUrl
    setLoading(true);setError('')
    documentBlob(`/documents/${documentId}/pages/${page}.png`,controller.signal).then(blob=>{objectUrl=URL.createObjectURL(blob);setUrl(objectUrl)}).catch(cause=>{if(cause.name!=='AbortError')setError(cause.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)}
  },[documentId,page])
  useEffect(()=>{if(highlight?.page)setPage(highlight.page)},[highlight])
  const control='rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40'
  return <section ref={container} aria-label="Original document viewer" className="flex min-h-[32rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
    <div className="space-y-3 border-b border-slate-200 bg-white p-3"><p className="break-all text-xs font-semibold text-slate-700">{metadata?.filename || 'Original membership form'}</p><div className="flex flex-wrap items-center gap-2"><ActionButton type="button" aria-label="Zoom out document" className={control} disabled={zoom<=0.5} onClick={()=>setZoom(Math.max(0.5,zoom-0.25))}><ZoomOut size={16}/></ActionButton><span className="text-xs tabular-nums text-slate-500">{Math.round(zoom*100)}%</span><ActionButton type="button" aria-label="Zoom in document" className={control} disabled={zoom>=3} onClick={()=>setZoom(Math.min(3,zoom+0.25))}><ZoomIn size={16}/></ActionButton><ActionButton type="button" aria-label="Rotate document" className={control} onClick={()=>setRotation((rotation+90)%360)}><RotateCw size={16}/></ActionButton><ActionButton type="button" aria-label="Fit document to page" className={control} onClick={()=>{setZoom(1);setRotation(0)}}><Scan size={16}/></ActionButton><ActionButton type="button" aria-label="Full-screen document preview" className={control} onClick={()=>container.current?.requestFullscreen?.()}><Expand size={16}/></ActionButton></div></div>
    {error&&<div className="p-4"><DemoNotice error message={error}/></div>}
    <div className="relative min-h-96 flex-1 overflow-auto p-4" style={{maxHeight:'75vh'}}>{loading&&<p role="status" className="rounded-xl bg-white p-4 text-xs text-slate-500">Preparing secure document preview…</p>}{url&&!loading&&<div className="relative mx-auto bg-white shadow-md" style={{width:`${zoom*100}%`,minWidth:240,transform:`rotate(${rotation}deg)`,transformOrigin:'center'}}><img alt={`Original form, page ${page}`} src={url} className="block h-auto w-full"/>{highlight&&highlight.page===page&&<span aria-label="Selected field region" className="pointer-events-none absolute border-2 border-amber-500 bg-amber-200/20" style={{left:`${highlight.x*100}%`,top:`${highlight.y*100}%`,width:`${highlight.width*100}%`,height:`${highlight.height*100}%`}}/>}</div>}</div>
    <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white p-3"><ActionButton type="button" className={control} disabled={page<=1||loading} onClick={()=>setPage(page-1)}>Previous</ActionButton><span className="text-xs text-slate-500">Page {page} of {metadata?.pageCount || '…'}</span><ActionButton type="button" className={control} disabled={!metadata||page>=metadata.pageCount||loading} onClick={()=>setPage(page+1)}>Next</ActionButton></div>
  </section>
}
