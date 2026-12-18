export const educationOptions = ['No Formal Education','Primary Education','Middle School','Junior High School','Senior High School','Technical/Vocational Education','Certificate','Diploma','Higher National Diploma',"Bachelor's Degree","Master's Degree",'Doctorate','Other']
export const memberTextFields = ['membershipId','name','surname','givenNames','maidenName','placeOfBirth','occupation','education','priorChurchAffiliation','baptizedBy','phone','alternativePhone','email','residentialAddress','postalAddress','gpsAddress','nationality','hometown','membershipCategory','household','commentsObservations']
export const memberDateFields = ['dateOfBirth','dateOfBaptism','dateOfAcceptance','dateAcceptedInLocalChurch','dateLeftLocalChurch','joinedOn']
export const memberSelections = {gender:['Male','Female'],maritalStatus:['Single','Married','Widowed','Divorced'],reasonForLeaving:['Transfer','Disfellowship','Resignation','Death']}
export const memberEmailError='Enter a valid email address, such as name@example.com, or leave this field blank.'
export function memberFieldLabel(key) {
  const office=/^churchOfficesHeld\.(\d+)\.(.+)$/.exec(key)
  if(office)return `Office ${Number(office[1])+1} — ${memberFieldLabel(office[2])}`
  return ({email:'Email address',givenNames:'Given name(s)',churchId:'Local congregation',departmentId:'Department',dateFrom:'Start date',dateTo:'End date',name:'Name'})[key] || key.replace(/([A-Z])/g,' $1').replace(/^./,letter=>letter.toUpperCase())
}
export function camelizeMember(value) {
  if(Array.isArray(value))return value.map(camelizeMember)
  if(!value || typeof value!=='object')return value
  return Object.fromEntries(Object.entries(value).map(([key,data])=>[key.replace(/_([a-z])/g,(_,letter)=>letter.toUpperCase()),camelizeMember(data)]))
}
export function formMember(member={},session={}) {
  const value=camelizeMember(member)
  return {
    ...Object.fromEntries(memberTextFields.map(key=>[key,value[key] || ''])),
    ...Object.fromEntries(memberDateFields.map(key=>[key,String(value[key] || '').slice(0,10)])),
    ...Object.fromEntries(Object.keys(memberSelections).map(key=>[key,value[key] || ''])),
    id:value.id,revision:value.revision,membershipId:value.membershipId || '',
    churchId:value.churchId || session.churchId || '',departmentId:value.departmentId || session.departmentId || '',
    status:value.status || 'Active',registrationState:value.registrationState || 'Complete',
    commentsObservations:value.commentsObservations ?? value.notes ?? '',
    churchOfficesHeld:(Array.isArray(value.churchOfficesHeld)?value.churchOfficesHeld:[]).filter(Boolean).map(row=>({...row,office:row.office || '',place:row.place || '',dateFrom:String(row.dateFrom || '').slice(0,10),dateTo:String(row.dateTo || '').slice(0,10)})),
    emergencyContact:{name:'',relationship:'',phone:'',nextOfKin:'',...value.emergencyContact},
  }
}
export function memberPayload(value,registrationState) {
  const payload=Object.fromEntries([...memberTextFields,...memberDateFields,...Object.keys(memberSelections),'churchId','departmentId','status','emergencyContact'].map(key=>[key,value[key] ?? null]))
  payload.churchOfficesHeld=(Array.isArray(value.churchOfficesHeld)?value.churchOfficesHeld:[]).filter(row=>row&&(row.office || row.place || row.dateFrom || row.dateTo)).map(row=>({id:row.id,office:row.office || '',place:row.place || '',dateFrom:row.dateFrom || null,dateTo:row.dateTo || null,congregationId:row.congregationId || null,officeReference:row.officeReference || null}))
  payload.registrationState=registrationState
  return payload
}
export function memberDate(value) {const iso=String(value || '').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(iso)?iso.split('-').reverse().join('/'):'Not recorded'}
