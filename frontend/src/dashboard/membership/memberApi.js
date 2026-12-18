import { apiRequest, apiUrl, ApiError } from '../../api/client'
import { camelizeMember } from './memberModel'

export async function memberRequest(path,options) {const result=await apiRequest(`/members${path}`,options);return result===null?null:{...result,data:camelizeMember(result?.data)}}
export async function documentBlob(path,signal) {
  const response=await fetch(apiUrl(`/members${path}`),{credentials:'include',signal})
  if(!response.ok){let error;try{error=(await response.json()).error}catch{ /* The HTTP status remains available. */ }throw new ApiError(error?.message || `Document request failed (${response.status}).`,{status:response.status,details:error?.fields})}
  return response.blob()
}
export async function downloadMemberDocument(path,filename,{print=false}={}) {
  const printWindow=print?window.open('','_blank'):null
  if(print && !printWindow)throw new Error('Allow pop-up windows to print this membership form.')
  if(printWindow){printWindow.opener=null;printWindow.document.title='Preparing membership record';printWindow.document.body.textContent='Preparing the printable membership record…'}
  try {
    const blob=await documentBlob(path),url=URL.createObjectURL(blob)
    if(printWindow){
      printWindow.document.body.textContent=''
      const frame=printWindow.document.createElement('iframe')
      frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0'
      frame.src=url
      frame.onload=()=>{setTimeout(()=>{try{frame.contentWindow.focus();frame.contentWindow.print()}catch{printWindow.focus()}},800)}
      printWindow.document.body.append(frame)
      printWindow.addEventListener('beforeunload',()=>URL.revokeObjectURL(url),{once:true})
    } else {
      const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
    }
  } catch(error){printWindow?.close();throw error}
}
export function uploadMembershipForm(file,churchId,onProgress,signal,rotation=0) {
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest(),body=new FormData()
    body.append('file',file);body.append('churchId',churchId);body.append('rotation',String(rotation))
    xhr.open('POST',apiUrl('/members/imports'));xhr.withCredentials=true
    xhr.upload.onprogress=event=>{if(event.lengthComputable)onProgress?.(Math.round(event.loaded/event.total*100))}
    xhr.onload=()=>{let result;try{result=JSON.parse(xhr.responseText)}catch{reject(new Error('The server returned an unreadable upload response.'));return}if(xhr.status<200||xhr.status>=300)reject(new ApiError(result.error?.message || 'Upload failed.',{status:xhr.status,details:result.error?.fields}));else resolve(camelizeMember(result.data))}
    xhr.onerror=()=>reject(new Error('The document upload could not reach the server.'))
    xhr.onabort=()=>reject(new Error('Upload cancelled.'))
    if(signal){if(signal.aborted){reject(new Error('Upload cancelled.'));return}signal.addEventListener('abort',()=>xhr.abort(),{once:true})}
    xhr.send(body)
  })
}
