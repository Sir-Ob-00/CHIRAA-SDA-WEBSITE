import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import LoadingState from '../../components/LoadingState'
import { ActionButton, ActionForm } from '../components/ActionControls'
import { DemoNotice, DemoPage, DemoRestricted } from '../components/DemoUi'
import { demoButton, demoSecondary } from '../demo/demoUiUtils'
import { useDemo } from '../demo/demoStore'
import { useWorkspace } from '../workspace/WorkspaceContext'
import MemberFields from './MemberFields'
import DuplicateReview from './DuplicateReview'
import { formMember, memberPayload } from './memberModel'
import { memberRequest } from './memberApi'
import useUnsavedMember from './useUnsavedMember'

export default function MemberEditor() {
  const state=useDemo(),{refresh}=useWorkspace(),{id}=useParams(),location=useLocation(),navigate=useNavigate()
  const [value,setValue]=useState(()=>formMember({},state.session)),[original,setOriginal]=useState(''),[loading,setLoading]=useState(!!id),[saving,setSaving]=useState(false)
  const [error,setError]=useState(''),[errors,setErrors]=useState({}),[duplicates,setDuplicates]=useState([])
  const key=useRef(crypto.randomUUID())
  useEffect(()=>{
    let active=true
    if(!id){const initial=formMember({},state.session);setValue(initial);setOriginal(JSON.stringify(initial));return()=>{active=false}}
    setLoading(true)
    memberRequest(`/${encodeURIComponent(id)}`).then(result=>{
      if(!active)return
      let initial=formMember(result.data,state.session)
      const merge=location.state?.mergeFrom
      if(merge&&location.state?.mergeConfirmed){const nonempty=Object.fromEntries(Object.entries(merge).filter(([key,value])=>!['id','revision','membershipId','registrationState','emergencyContact','churchOfficesHeld'].includes(key)&&value!==null&&value!==''));initial={...initial,...nonempty,churchOfficesHeld:[...initial.churchOfficesHeld,...(merge.churchOfficesHeld || [])]}}
      setValue(initial);setOriginal(JSON.stringify(formMember(result.data,state.session)))
    }).catch(cause=>active&&setError(cause.message)).finally(()=>active&&setLoading(false))
    return()=>{active=false}
  },[id,location.state,state.session])
  const dirty=!!original&&JSON.stringify(value)!==original
  useUnsavedMember(dirty&&!saving)
  if(!['system-admin','local-church-clerk'].includes(state.session.role))return <DemoRestricted/>
  const save=async(registrationState,{allowDuplicate=false}={})=>{
    if(saving)return
    setSaving(true);setError('');setErrors({})
    try {
      const payload={...memberPayload(value,registrationState),allowDuplicate}
      const response=await memberRequest(id?`/${encodeURIComponent(id)}`:'',{method:id?'PATCH':'POST',body:payload,headers:{'Idempotency-Key':key.current,...(id?{'If-Match':`"rev-${value.revision}"`}:{})}})
      setOriginal(JSON.stringify(value));await refresh();navigate(`/cdsdac/members/${response.data.id}?saved=${registrationState==='Draft'?'draft':'member'}`,{replace:true})
    } catch(cause){setError(cause.message);if(cause.code==='POTENTIAL_DUPLICATE')setDuplicates(cause.details?.candidates || []);else setErrors(cause.details || {})}
    finally{setSaving(false)}
  }
  if(loading)return <LoadingState title="Opening member record"/>
  return <DemoPage title={id?'Edit member':'Add member'} description="FF03 - Member Record. Save incomplete historical information as a draft without inventing missing details.">
    <Link to="/cdsdac/members" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"><ArrowLeft size={16}/>Membership register</Link>
    <DemoNotice error message={error}/>
    {location.state?.mergeConfirmed&&<DemoNotice message="You are reviewing changes to an existing member. Compare the combined information and save only after confirming it."/>}
    <ActionForm className="space-y-6" onSubmit={event=>{event.preventDefault();return save(event.nativeEvent.submitter?.value==='Draft'?'Draft':value.registrationState==='Legacy'?'Legacy':'Complete')}}>
      <fieldset disabled={saving} className="min-w-0 space-y-6">
        <MemberFields value={value} onChange={setValue} state={state} errors={errors} legacy={value.registrationState==='Legacy'}/>
        <DuplicateReview candidates={duplicates} onContinue={()=>save('Complete',{allowDuplicate:true})} onUpdate={candidate=>{if(window.confirm('Open this existing record with the entered information for review? No changes will be saved automatically.'))navigate(`/cdsdac/members/${candidate.id}/edit`,{state:{mergeFrom:value,mergeConfirmed:true}})}}/>
        <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur"><p className="text-xs text-slate-500">{dirty?'Unsaved changes':'Member information'}</p><div className="flex flex-wrap gap-3"><ActionButton type="button" className={demoSecondary} onClick={()=>{if(!dirty||window.confirm('Discard unsaved membership changes?'))navigate('/cdsdac/members')}}>Cancel</ActionButton><ActionButton type="submit" value="Draft" formNoValidate className={demoSecondary}>Save draft</ActionButton><ActionButton type="submit" value="Complete" formNoValidate={value.registrationState==='Legacy'} className={demoButton}><Save size={16}/>{id?'Save member':'Register member'}</ActionButton></div></div>
      </fieldset>
    </ActionForm>
  </DemoPage>
}
