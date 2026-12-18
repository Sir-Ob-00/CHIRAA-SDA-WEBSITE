import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Camera, FileUp, RotateCw, Trash2, Upload } from 'lucide-react'
import { ActionButton, ActionForm } from '../components/ActionControls'
import { DemoNotice, DemoPage, DemoRestricted } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../demo/demoUiUtils'
import { useDemo } from '../demo/demoStore'
import { uploadMembershipForm } from './memberApi'

export default function ImportUpload() {
  const state=useDemo(),navigate=useNavigate(),[params]=useSearchParams(),fileInput=useRef(null),camera=useRef(null),uploadController=useRef(null)
  const [file,setFile]=useState(null),[url,setUrl]=useState(''),[rotation,setRotation]=useState(0),[churchId,setChurchId]=useState(state.session.churchId || params.get('churchId') || ''),[error,setError]=useState(''),[progress,setProgress]=useState(null),[dragging,setDragging]=useState(false)
  useEffect(()=>{if(!file){setUrl('');return}const preview=URL.createObjectURL(file);setUrl(preview);return()=>URL.revokeObjectURL(preview)},[file])
  useEffect(()=>()=>uploadController.current?.abort(),[])
  if(!['system-admin','local-church-clerk'].includes(state.session.role))return <DemoRestricted/>
  const select=file=>{
    setError('');setRotation(0)
    if(!file)return
    if(!['application/pdf','image/jpeg','image/png'].includes(file.type)){setError('Choose a PDF, JPEG or PNG document.');return}
    if(file.size>20*1024*1024){setError('Choose a document of 20 MB or smaller.');return}
    setFile(file)
  }
  return <DemoPage title="Upload completed form" description="Upload a physical or electronically completed FF03 form. Extraction creates a review, never an automatic final registration.">
    <Link to="/cdsdac/members" className="text-sm font-semibold text-indigo-600">Back to membership register</Link>
    <DemoNotice error message={error}/>
    <ActionForm className="space-y-6" onSubmit={async event=>{
      event.preventDefault();if(!file){setError('Choose a completed membership form.');return}setError('');setProgress(0);uploadController.current=new AbortController()
      try{const job=await uploadMembershipForm(file,churchId,setProgress,uploadController.current.signal,rotation);navigate(`/cdsdac/members/imports/${job.id}${rotation?`?rotation=${rotation}`:''}`)}catch(cause){setError(cause.message)}finally{setProgress(null)}
    }}>
      <label className="block max-w-lg space-y-2 text-sm font-semibold text-slate-700"><span>Local congregation *</span><select aria-label="Import congregation" required disabled={state.session.role==='local-church-clerk'||progress!==null} className={demoControl} value={churchId} onChange={event=>setChurchId(event.target.value)}><option value="">Choose a congregation</option>{state.congregations.map(church=><option key={church.id} value={church.id}>{church.name}</option>)}</select></label>
      <div onDragOver={event=>{event.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={event=>{event.preventDefault();setDragging(false);if(progress===null)select(event.dataTransfer.files[0])}} className={`space-y-4 rounded-2xl border-2 border-dashed p-6 text-center sm:p-10 ${dragging?'border-indigo-400 bg-indigo-50':'border-slate-300 bg-white'}`}>
        <FileUp size={36} className="mx-auto text-indigo-500"/><h2 className="text-lg font-bold text-slate-900">Drop a completed form here</h2><p className="text-sm text-slate-500">PDF, scanned PDF, JPEG or PNG · up to 20 MB</p>
        <input ref={fileInput} type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" aria-label="Choose completed form" onChange={event=>select(event.target.files[0])}/><input ref={camera} type="file" accept="image/jpeg,image/png" capture="environment" className="sr-only" aria-label="Capture membership form photograph" onChange={event=>select(event.target.files[0])}/>
        <div className="flex flex-wrap justify-center gap-3"><ActionButton type="button" disabled={progress!==null} className={demoSecondary} onClick={()=>fileInput.current.click()}>Choose / replace file</ActionButton><ActionButton type="button" disabled={progress!==null} className={demoSecondary} onClick={()=>camera.current.click()}><Camera size={16}/>Take photo</ActionButton></div>
      </div>
      {file&&<section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="break-all text-sm font-bold text-slate-800">{file.name}</h2><p className="mt-1 text-xs text-slate-500">{(file.size/1024/1024).toFixed(2)} MB</p></div><div className="flex gap-2"><ActionButton type="button" className={demoSecondary} disabled={progress!==null} onClick={()=>setRotation((rotation+90)%360)}><RotateCw size={15}/>Rotate preview</ActionButton><ActionButton type="button" className={demoSecondary} disabled={progress!==null} onClick={()=>setFile(null)}><Trash2 size={15}/>Remove</ActionButton></div></div>{file.type==='application/pdf'?<iframe title="Selected membership PDF" src={url} sandbox="" className="h-[30rem] w-full rounded-xl border border-slate-200"/>:<div className="max-h-[35rem] overflow-auto rounded-xl bg-slate-100 p-4"><img src={url} alt="Selected form preview" style={{transform:`rotate(${rotation}deg)`}} className="mx-auto max-h-[32rem] object-contain"/></div>}<p className="text-xs text-slate-500">The original is preserved. Rotation can also be adjusted during document review.</p></section>}
      {progress!==null&&<div role="status" className="space-y-2 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800"><p>{progress<100?`Uploading document · ${progress}%`:'Validating and securely storing document…'}</p><progress max="100" value={progress} className="w-full"/><ActionButton type="button" className="text-xs underline" onClick={()=>uploadController.current?.abort()}>Cancel upload</ActionButton></div>}
      <div className="flex flex-wrap gap-3"><ActionButton type="submit" disabled={!file||!churchId||progress!==null} className={demoButton}><Upload size={16}/>Upload and review</ActionButton><Link className={demoSecondary} to="/cdsdac/members/imports">Import history</Link></div>
    </ActionForm>
  </DemoPage>
}
