import { FF03_CHOICES, FF03_PAGE, FF03_REGIONS, officeRegions } from './pdf.js'
import { dateFields, emptyExtraction, selections } from './fields.js'

const labels = new Set(['surname','given names','maiden name','place of birth','date of birth','male','female','single','married','widowed','divorced','occupation','education','prior church affiliation','date of baptism','baptized by','date of acceptance','date accepted in local church','date left local church','transfer','disfellowship','resignation','death','church offices held','place','date from','to','comments observations','ff03 form 3'])
const normalized = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
export function normalizeExtractedDate(value) {
  if(!value)return {value:null}
  const text=String(value).trim()
  let iso=text, ambiguous=false
  const match=/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(text)
  if(match) {iso=`${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`;ambiguous=Number(match[1])<=12 && Number(match[2])<=12 && match[1]!==match[2]}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return {value:null,error:'Unrecognised date. Enter the confirmed date from the original form.'}
  const date=new Date(`${iso}T00:00:00Z`)
  if(Number.isNaN(date.getTime()) || date.toISOString().slice(0,10)!==iso)return {value:null,error:'Invalid calendar date. Review the original document.'}
  return {value:iso,...(ambiguous?{error:'Ambiguous date: interpreted as DD/MM/YYYY. Confirm it against the original.'}:{})}
}

export function normalizeExtractedFields(raw) {
  const information={...emptyExtraction(),...raw}, errors=[]
  for(const key of dateFields) {
    if(!Object.hasOwn(information,key))continue
    const parsed=normalizeExtractedDate(information[key]);information[key]=parsed.value
    if(parsed.error)errors.push({field:key,message:parsed.error,rawValue:raw[key]})
  }
  for(const [key,options] of Object.entries(selections)) {
    const input=information[key]
    const values=Array.isArray(input)?input:input?[input]:[]
    const matched=[...new Set(values.flatMap(value=>options.filter(option=>normalized(option)===normalized(value))))]
    information[key]=matched.length===1?matched[0]:null
    if(values.length && (matched.length!==1 || values.length>1))errors.push({field:key,message:'Conflicting or unrecognised marked selections. Select the correct option manually.',rawValue:input})
  }
  information.churchOfficesHeld=(Array.isArray(raw.churchOfficesHeld)?raw.churchOfficesHeld:[]).filter(row=>Object.values(row).some(value=>String(value || '').trim())).map((row,index)=>{
    const value={office:row.office || '',place:row.place || '',dateFrom:null,dateTo:null}
    for(const key of ['dateFrom','dateTo']) {const parsed=normalizeExtractedDate(row[key]);value[key]=parsed.value;if(parsed.error)errors.push({field:`churchOfficesHeld.${index}.${key}`,message:parsed.error,rawValue:row[key]})}
    if(!value.office)errors.push({field:`churchOfficesHeld.${index}.office`,message:'Confirm the office name for this populated row.'})
    return value
  })
  return {information,errors}
}

export function mapPositionedText(pages,{method='pdf-text',selectionMarks={}}={}) {
  const raw=emptyExtraction(), confidence={}, regions={}
  const first=pages[0] || {words:[]}
  const within=(word,[x,y,w,h])=>word.x+word.width/2>=x && word.x+word.width/2<=x+w && word.y+word.height/2>=y && word.y+word.height/2<=y+h
  const read=(region,field)=>{
    const words=first.words.filter(word=>within(word,region) && !labels.has(normalized(word.text))).sort((a,b)=>Math.abs(a.y-b.y)>7?a.y-b.y:a.x-b.x)
    const text=words.map(word=>word.text).join(' ').trim()
    const scores=words.map(word=>word.confidence).filter(value=>Number.isFinite(value))
    const score=scores.length?scores.reduce((sum,value)=>sum+value,0)/scores.length:undefined
    confidence[field]={status:text?(method==='local-ocr' && (score??0)>=0.85?'High confidence':'Needs review'):'Missing information',...(score!==undefined?{score}:{}),source:method}
    regions[field]={page:1,x:region[0]/FF03_PAGE.width,y:region[1]/FF03_PAGE.height,width:region[2]/FF03_PAGE.width,height:region[3]/FF03_PAGE.height}
    return text || null
  }
  for(const [field,region] of Object.entries(FF03_REGIONS))raw[field]=read(region,field)
  raw.churchOfficesHeld=Array.from({length:9},(_,index)=>{
    const keys=['office','place','dateFrom','dateTo']
    return Object.fromEntries(officeRegions(index).map((region,column)=>[keys[column],read(region,`churchOfficesHeld.${index}.${keys[column]}`)]))
  }).filter(row=>Object.values(row).some(Boolean))
  for(const [field,options] of Object.entries(FF03_CHOICES)) {
    const marks=selectionMarks[field] || []
    raw[field]=marks.length===1?marks[0]:marks.length?marks:null
    confidence[field]={status:marks.length===1?'Needs review':marks.length>1?'Needs review':'Missing information',source:method}
    const minX=Math.min(...options.map(([,x])=>x)),maxX=Math.max(...options.map(([,x])=>x))+40,y=options[0][2]
    regions[field]={page:1,x:minX/FF03_PAGE.width,y:(y-5)/FF03_PAGE.height,width:(maxX-minX)/FF03_PAGE.width,height:20/FF03_PAGE.height}
  }
  // Continuations produced by this system explicitly label their additional records.
  for(const page of pages.slice(1)) {
    const lines=[]
    for(const word of page.words.slice().sort((a,b)=>Math.abs(a.y-b.y)>7?a.y-b.y:a.x-b.x)) {
      const line=lines.at(-1)
      if(line && Math.abs(line.y-word.y)<8)line.text+=` ${word.text}`
      else lines.push({y:word.y,text:word.text})
    }
    let section=null
    for(const line of lines) {
      if(/ADDITIONAL CHURCH OFFICE/i.test(line.text)){section='office';continue}
      if(/COMMENTS\s*OBSERVATIONS/i.test(line.text)){section='comments';continue}
      if(/FF03|MEMBER RECORD|^FF03-/i.test(line.text))continue
      if(section==='office' && line.text.includes('|')) {
        const [office,place,dates]=line.text.split('|').map(value=>value.trim())
        const match=/(\d{2}\/\d{2}\/\d{4})?\s*-\s*(\d{2}\/\d{2}\/\d{4})?/.exec(dates || '')
        raw.churchOfficesHeld.push({office,place,dateFrom:match?.[1] || null,dateTo:match?.[2] || null});section=null
      } else if(section==='comments')raw.commentsObservations=[raw.commentsObservations,line.text].filter(Boolean).join('\n')
    }
  }
  return {raw,...normalizeExtractedFields(raw),confidence,regions}
}
