import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FileCheck, RotateCw, Save } from 'lucide-react'
import LoadingState from '../../components/LoadingState'
import { ActionButton, ActionForm } from '../components/ActionControls'
import { DemoNotice, DemoPage, DemoRestricted, DemoStatus } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary } from '../demo/demoUiUtils'
import { useDemo } from '../demo/demoStore'
import { useWorkspace } from '../workspace/WorkspaceContext'
import DocumentViewer from './DocumentViewer'
import MemberFields from './MemberFields'
import DuplicateReview from './DuplicateReview'
import { formMember, memberPayload } from './memberModel'
import { memberRequest } from './memberApi'
import useUnsavedMember from './useUnsavedMember'

export default function ImportReview() {
  const state=useDemo(),{refresh}=useWorkspace(),{id}=useParams(),navigate=useNavigate()
  const [job,setJob]=useState(null),[value,setValue]=useState(null),[error,setError]=useState(''),[errors,setErrors]=useState({}),[duplicates,setDuplicates]=useState([]),[confirmed,setConfirmed]=useState(false),[confirmUpdate,setConfirmUpdate]=useState(false),[updateTarget,setUpdateTarget]=useState(null),[saving,setSaving]=useState(false),[mobilePanel,setMobilePanel]=useState('form'),[highlight,setHighlight]=useState(null),[rotation,setRotation]=useState(0)
  const original=useRef(''),initialized=useRef(false)
  const jobStatus=job?.status
  useEffect(()=>{
    const controller=new AbortController();let live=true
    const load=async()=>{
      try{const result=await memberRequest(`/imports/${id}`,{signal:controller.signal});if(!live)return;setJob(result.data)
        if(!initialized.current && !['Uploaded','Processing'].includes(result.data.status)){
          const initial=formMember({...result.data.extractedInformation,...(result.data.correctedInformation || {}),churchId:result.data.churchId},state.session)
          setValue(initial);original.current=JSON.stringify(initial);setRotation(result.data.rotation || 0);initialized.current=true
        }
      }catch(cause){if(live&&cause.name!=='AbortError')setError(cause.message)}
    }
    load();const timer=!jobStatus || ['Uploaded','Processing'].includes(jobStatus)?setInterval(load,2500):null
    return()=>{live=false;controller.abort();clearInterval(timer)}
  },[id,state.session,jobStatus])
  const busy=job&&['Uploaded','Processing'].includes(job.status),dirty=!!value&&JSON.stringify(value)!==original.current
  useUnsavedMember(dirty&&!saving)
  if(!['system-admin','local-church-clerk'].includes(state.session.role))return <DemoRestricted/>
  const action=async(path,body={})=>{setError('');const result=await memberRequest(`/imports/${id}/${path}`,{method:'POST',body});setJob(result.data);return result.data}
  const save=async(mode,{allowDuplicate=false}={})=>{
    if(saving || !value)return
    if(mode==='confirm'&&!confirmed){setError('Confirm that you have reviewed the original document before registering.');return}
    if(mode==='confirm'&&updateTarget&&!confirmUpdate){setError('Explicitly confirm updating the selected existing member.');return}
    setSaving(true);setError('');setErrors({})
    try {
      const body={data:{...memberPayload(value,mode==='confirm'?'Complete':'Draft'),allowDuplicate},confirmed,confirmUpdate,updateMemberId:updateTarget?.id,memberRevision:updateTarget?.revision}
      const result=await memberRequest(`/imports/${id}/${mode}`,{method:'POST',body,headers:{'If-Match':`"rev-${job.revision}"`}})
      original.current=JSON.stringify(value);setJob(result.data)
      if(mode==='confirm'){await refresh();navigate(`/cdsdac/members/${result.data.member?.id || result.data.memberId}?saved=import`,{replace:true})}
    }catch(cause){setError(cause.message);if(cause.code==='POTENTIAL_DUPLICATE')setDuplicates(cause.details?.candidates || []);else setErrors(cause.details || {})}
    finally{setSaving(false)}
  }
  if(!job)return error?<DemoPage title="Import unavailable"><DemoNotice error message={error}/><Link className={demoSecondary} to="/cdsdac/members/imports">Import history</Link></DemoPage>:<LoadingState title="Opening membership import"/>
  const finished=['Completed','Cancelled'].includes(job.status)
  return <DemoPage title="Review completed form" description="Compare extracted values with the original. No member is registered until you confirm the reviewed information.">
    <div className="flex flex-wrap items-center justify-between gap-3"><Link to="/cdsdac/members/imports" className="text-sm font-semibold text-indigo-600">Back to import history</Link><DemoStatus value={job.status}/></div>
    <DemoNotice error message={error}/>
    <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"><div className="min-w-0 flex-1"><h2 className="break-all text-sm font-bold text-slate-800">{job.originalFilename}</h2><p role="status" className="mt-1 text-xs text-slate-500">{job.processingMessage || job.status}{job.extractionMethod?` · ${job.extractionMethod}`:''}</p></div>{!finished&&<><label className="flex items-center gap-2 text-xs text-slate-600">Extraction rotation<select aria-label="Extraction rotation" className={`${demoControl} w-auto`} disabled={busy||saving} value={rotation} onChange={event=>setRotation(Number(event.target.value))}>{[0,90,180,270].map(angle=><option key={angle} value={angle}>{angle}°</option>)}</select></label><ActionButton type="button" disabled={busy||saving} className={demoSecondary} onClick={async()=>{if(!dirty||window.confirm('Reprocess the source document? Saved corrections remain available.'))await action('process',{rotation})}}><RotateCw size={15}/>{job.status==='Failed'?'Retry extraction':'Reprocess document'}</ActionButton><ActionButton type="button" className={demoSecondary} disabled={saving} onClick={async()=>{const updated=await action('manual');if(!value){const initial=formMember({...updated.extractedInformation,...(updated.correctedInformation || {}),churchId:updated.churchId},state.session);setValue(initial);original.current=JSON.stringify(initial);initialized.current=true}}}>Use manual review</ActionButton></>}</section>
    {job.validationErrors?.length>0&&<div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">{job.validationErrors.map((warning,index)=><p key={index} className="text-xs leading-relaxed text-amber-900"><strong>{warning.field}:</strong> {warning.message}{warning.rawValue?` Original extracted value: ${Array.isArray(warning.rawValue)?warning.rawValue.join(', '):String(warning.rawValue)}`:''}</p>)}</div>}
    {finished&&<DemoNotice message={job.status==='Completed'?'This import has already been registered. Repeated confirmation will not create another member.':'This import has been cancelled. Its original is retained according to document retention policy.'}/>}
    {job.memberId&&<Link className={demoButton} to={`/cdsdac/members/${job.memberId}`}>View registered member</Link>}
    <div className="flex gap-2 lg:hidden"><ActionButton type="button" className={mobilePanel==='form'?demoButton:demoSecondary} onClick={()=>setMobilePanel('form')}>Extracted information</ActionButton><ActionButton type="button" className={mobilePanel==='document'?demoButton:demoSecondary} onClick={()=>setMobilePanel('document')}>Original document</ActionButton></div>
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className={`${mobilePanel==='document'?'':'hidden'} lg:sticky lg:top-4 lg:block`}>{job.documentId&&<DocumentViewer documentId={job.documentId} highlight={['pdf-text','fillable-pdf'].includes(job.extractionMethod)?highlight:null}/>}</div>
      <div className={`${mobilePanel==='form'?'':'hidden'} min-w-0 lg:block`}>
        {busy?<div className="space-y-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-6"><p role="status" className="font-semibold text-indigo-900">{job.processingMessage || 'Waiting for the document worker…'}</p><p className="text-sm text-indigo-700">You can leave this page and return through Import History. If recognition is unavailable, choose Use manual review.</p></div>:value&&<ActionForm className="space-y-5" onSubmit={event=>{event.preventDefault();return save(event.nativeEvent.submitter?.value==='draft'?'draft':'confirm')}}>
          {!finished&&<ActionButton type="button" className={demoSecondary} onClick={()=>{if(!dirty||window.confirm('Replace the editable fields with the latest extracted values?'))setValue(formMember({...job.extractedInformation,churchId:job.churchId},state.session))}}>Load latest extracted values</ActionButton>}
          <fieldset disabled={finished||saving} className="min-w-0 space-y-5"><MemberFields value={value} onChange={setValue} state={state} errors={errors} confidence={job.fieldConfidence} regions={job.fieldRegions} onFieldFocus={setHighlight}/>
            <DuplicateReview candidates={duplicates} onContinue={()=>save('confirm',{allowDuplicate:true})} onUpdate={async candidate=>{const result=await memberRequest(`/${candidate.id}`);setUpdateTarget(result.data);setDuplicates([]);setConfirmUpdate(false);setValue({...value,status:result.data.status})}}/>
            {updateTarget&&<div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><p>Updating existing member: <strong>{updateTarget.name}</strong>. Blank source values preserve existing information. Historical offices are retained, and existing membership status stays unchanged.</p><label className="flex items-start gap-2"><input type="checkbox" checked={confirmUpdate} onChange={event=>setConfirmUpdate(event.target.checked)}/><span>I explicitly confirm updating this existing member with the reviewed information.</span></label><ActionButton type="button" className="text-xs underline" onClick={()=>{setUpdateTarget(null);setConfirmUpdate(false)}}>Cancel existing-member update</ActionButton></div>}
            <label className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)} className="mt-1 accent-indigo-600"/><span>I have checked every entered field, date, marked selection and office appointment against the original form.</span></label>
            <div className="sticky bottom-0 z-20 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg"><ActionButton type="submit" value="draft" formNoValidate className={demoSecondary}><Save size={15}/>Save import draft</ActionButton><ActionButton type="submit" value="confirm" disabled={!confirmed} className={demoButton}><FileCheck size={15}/>{updateTarget?'Confirm member update':'Confirm and register member'}</ActionButton><ActionButton type="button" className="rounded-lg px-3 py-2 text-sm font-semibold text-red-700" onClick={async()=>{if(window.confirm('Cancel this pending import? Its document will be retained according to policy.')){await action('cancel');original.current=JSON.stringify(value)}}}>Cancel import</ActionButton></div>
          </fieldset>
        </ActionForm>}
      </div>
    </div>
  </DemoPage>
}
