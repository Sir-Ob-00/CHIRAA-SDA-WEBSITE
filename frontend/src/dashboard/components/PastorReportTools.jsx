import { useEffect,useState } from 'react'
import { apiData,queryString } from '../../api/client'
import { useDemo } from '../demo/demoStore'
import { pastorSummary,pastorTotals } from '../demo/pastorModel'
import { quarterForPeriod } from '../demo/clerkModel'
import { ActionButton } from './ActionControls'
import { DemoNotice,DemoTable } from './DemoUi'
import { demoControl,demoSecondary,money } from '../demo/demoUiUtils'

export function PastorComparison({churchIds}) {
  const state=useDemo(),[period,setPeriod]=useState(''),[previous,setPrevious]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(false)
  useEffect(()=>{
    if(!period || period===state.session.periodId)return
    const controller=new AbortController()
    setLoading(true);setError('');setPrevious(null)
    apiData(`/districts/${encodeURIComponent(state.session.districtId)}/pastor-reports${queryString({periodId:period,quarter:quarterForPeriod(period)})}`,{signal:controller.signal}).then(data=>{
      if(controller.signal.aborted)return
      const camel=row=>Object.fromEntries(Object.entries(row).map(([key,value])=>[key.replace(/_([a-z])/g,(_,letter)=>letter.toUpperCase()),value]))
      const clerkReports=(data.clerkReports || data.clerk_reports || []).map(camel).map(row=>({...row,submittedSnapshot:row.submittedSnapshot}))
      setPrevious({...state,clerkReports,treasuryReports:(data.treasuryReports || data.treasury_reports || []).map(camel)})
    }).catch(cause=>{if(cause.name!=='AbortError')setError(cause.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return()=>controller.abort()
    // The returned comparison is independent of the current workspace records.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[period,state.session.districtId,state.session.periodId])
  const current=pastorTotals(state,churchIds),prior=previous?pastorTotals(previous,churchIds,period):null
  return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"><label className="block max-w-sm space-y-2 text-sm font-semibold"><span>Compare with another month</span><select aria-label="Comparison month" className={demoControl} value={period} onChange={event=>setPeriod(event.target.value)}><option value="">Choose a month</option>{state.reportingPeriods.filter(row=>row.id!==state.session.periodId).map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label><DemoNotice error message={error}/>{loading&&<p role="status">Loading comparison…</p>}{period&&prior&&<><p className="text-xs text-slate-500">Submitted clerk snapshots: {current.clerkCoverage} now, {prior.clerkCoverage} in comparison. Treasury snapshots: {current.treasuryCoverage} now, {prior.treasuryCoverage} in comparison. Membership and baptisms use the quarter containing each month.</p><DemoTable headings={['Measure',state.session.periodId,period,'Change']}>{[['Members (quarter)','members',false],['Baptisms (quarter)','baptisms',false],['Receipts (month)','receipts',true],['Balance (month)','balance',true]].map(([label,key,currency])=>{
      const show=value=>value===null?'Not reported':currency?money(value):value
      const comparable=current[currency?'treasuryChurchIds':'clerkChurchIds']===prior[currency?'treasuryChurchIds':'clerkChurchIds'] && current[key]!==null && prior[key]!==null
      return <tr key={key}>{[label,show(current[key]),show(prior[key]),comparable?show(current[key]-prior[key]):'Insufficient or different coverage'].map((value,index)=><td key={index} className="px-5 py-3">{value}</td>)}</tr>
    })}</DemoTable></>}</section>
}

export function PastorExport({churchIds,reports}) {
  const state=useDemo()
  const download=()=>{
    const rows=[['Type','Congregation','Period','Department','Status','Members','Baptisms','Attendance visits','Receipts','Expenses','Balance']]
    for(const id of churchIds){const summary=pastorSummary(state,id),name=state.congregations.find(row=>row.id===id)?.name
      rows.push(['Clerk',name,summary.quarter,'',summary.clerk?.status || 'Not submitted',summary.figures?.registeredMembers??'Not reported',summary.figures?.baptisms??'Not reported',summary.figures?.attendanceTotal??'Not reported','','',''])
      rows.push(['Treasury',name,state.session.periodId,'',summary.treasury?.status || 'Not submitted','','','',summary.treasuryFigures?.receipts??'Not reported',summary.treasuryFigures?.expenses??'Not reported',summary.treasuryFigures?.balance??'Not reported'])
    }
    for(const report of reports)rows.push(['Department',state.congregations.find(row=>row.id===report.churchId)?.name || 'District-wide',report.month,state.departments.find(row=>row.id===report.departmentId)?.name,report.status,'','',report.attendance,'','',''])
    const cell=value=>`"${String(value??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')}"`
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a');link.href=url;link.download=`Pastor-Reports-${state.session.periodId}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <div className="pastor-print-hide flex flex-wrap gap-3"><ActionButton className={demoSecondary} onClick={()=>window.print()}>Print reports</ActionButton><ActionButton className={demoSecondary} onClick={download}>Export CSV</ActionButton></div>
}
