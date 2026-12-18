import path from 'node:path'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { ApiError } from '../middleware/errors.js'
import { emptyExtraction, ff03Fields } from './fields.js'
import { FF03_CHOICES, FF03_PAGE, pdfDependencies } from './pdf.js'
import { mapPositionedText, normalizeExtractedFields } from './extraction-mapping.js'
import { prepareMembershipImage } from './image-preprocessing.js'

const packageRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')

async function pdfReader(buffer) {
  const canvas=await import('@napi-rs/canvas')
  for(const name of ['DOMMatrix','ImageData','Path2D'])if(!globalThis[name])globalThis[name]=canvas[name]
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs')
  return pdfjs.getDocument({data:new Uint8Array(buffer),isEvalSupported:false,useSystemFonts:true,standardFontDataUrl:path.join(packageRoot,'node_modules/pdfjs-dist/standard_fonts/').replaceAll('\\','/')}).promise
}

async function directFields(buffer) {
  const {PDFDocument}=await pdfDependencies()
  const pdf=await PDFDocument.load(buffer,{updateMetadata:false}), raw=emptyExtraction(), confidence={},regions={},offices=[]
  const aliases=new Map(ff03Fields.map(key=>[key.toLowerCase().replace(/[^a-z]/g,''),key]))
  let populated=0
  for(const field of pdf.getForm().getFields()) {
    const name=field.getName()
    let value=typeof field.getText==='function'?field.getText():typeof field.getSelected==='function'?field.getSelected():null
    if(Array.isArray(value))value=value.length===1?value[0]:value
    if(!value || (Array.isArray(value)&&!value.length))continue
    const office=/^office_(\d+)_(office|place|dateFrom|dateTo)$/.exec(name)
    const key=aliases.get(name.toLowerCase().replace(/[^a-z]/g,''))
    if(office){offices[Number(office[1])]||={};offices[Number(office[1])][office[2]]=value;populated++}
    else if(key){raw[key]=value;confidence[key]={status:'High confidence',source:'fillable-pdf'};populated++}
  }
  raw.churchOfficesHeld=offices.filter(Boolean)
  if(!populated)return null
  const normalized=normalizeExtractedFields(raw)
  for(const error of normalized.errors)confidence[error.field]={status:'Needs review',source:'fillable-pdf'}
  return {method:'fillable-pdf',raw,confidence,regions,...normalized}
}

async function digitalText(buffer) {
  const pdf=await pdfReader(buffer),pages=[]
  try {
    for(let index=1;index<=pdf.numPages;index++) {
      const page=await pdf.getPage(index),viewport=page.getViewport({scale:1}),content=await page.getTextContent()
      const words=content.items.filter(item=>item.str?.trim()).map(item=>({text:item.str,x:item.transform[4]/viewport.width*FF03_PAGE.width,y:(viewport.height-item.transform[5]-Math.abs(item.transform[3]))/viewport.height*FF03_PAGE.height,width:item.width/viewport.width*FF03_PAGE.width,height:Math.abs(item.transform[3])/viewport.height*FF03_PAGE.height}))
      pages.push({words})
    }
  } finally {await pdf.loadingTask.destroy()}
  const mapped=mapPositionedText(pages,{method:'pdf-text'})
  const populated=Object.entries(mapped.information).filter(([key,value])=>key!=='churchOfficesHeld' && value).length+mapped.information.churchOfficesHeld.length
  return populated?{method:'pdf-text',...mapped}:null
}

async function renderedPages(buffer,mime) {
  if(mime!=='application/pdf')return [buffer]
  const pdf=await pdfReader(buffer),canvasModule=await import('@napi-rs/canvas'),images=[]
  try {
    for(let index=1;index<=pdf.numPages;index++) {
      const page=await pdf.getPage(index),base=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(2.5,1800/base.width,2600/base.height)}),canvas=canvasModule.createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
      await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
      images.push(canvas.toBuffer('image/png'))
      page.cleanup()
    }
  } finally {await pdf.loadingTask.destroy()}
  return images
}

async function markedCircles(image) {
  const sharp=(await import('sharp')).default
  const {data,info}=await sharp(image).grayscale().raw().toBuffer({resolveWithObject:true})
  const selected={}
  for(const [field,options] of Object.entries(FF03_CHOICES)) {
    selected[field]=[]
    for(const [option,x,y] of options) {
      const cx=(x+3.5)/FF03_PAGE.width*info.width,cy=(y+3.5)/FF03_PAGE.height*info.height,radius=1.8/FF03_PAGE.width*info.width
      let dark=0,total=0
      for(let py=Math.floor(cy-radius);py<=cy+radius;py++)for(let px=Math.floor(cx-radius);px<=cx+radius;px++)if(px>=0&&py>=0&&px<info.width&&py<info.height&&(px-cx)**2+(py-cy)**2<radius**2){total++;if(data[py*info.width+px]<135)dark++}
      if(total && dark/total>0.3)selected[field].push(option)
    }
  }
  return selected
}

async function localOcr(buffer,mime,rotation,onProgress) {
  const {createWorker,PSM}=await import('tesseract.js')
  const language=process.env.MEMBER_OCR_LANG_PATH || path.join(packageRoot,'node_modules/@tesseract.js-data/eng/4.0.0_best_int')
  // Never fall back to an implicit language-model CDN at request time.
  try {await fs.access(path.join(language,'eng.traineddata.gz'))}catch{throw new ApiError(503,'OCR_LANGUAGE_MISSING','Install the local English traineddata package or configure MEMBER_OCR_LANG_PATH. Manual review remains available.')}
  const worker=await createWorker('eng',1,{langPath:language,cacheMethod:'none',gzip:true,logger:()=>{},errorHandler:()=>{}})
  const pages=[],images=await renderedPages(buffer,mime)
  let marks={}
  try {
    await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT,user_defined_dpi:'216',preserve_interword_spaces:'1'})
    for(let index=0;index<images.length;index++) {
      await onProgress?.(`Recognising page ${index+1} of ${images.length}`)
      let image=await prepareMembershipImage(images[index],rotation)
      let recognized=await worker.recognize(image,{}, {text:true,tsv:true,blocks:true})
      const anchorScore=text=>['PERSONAL','SURNAME','BAPTISM','EDUCATION','MEMBER','OBSERVATIONS'].filter(word=>text.toUpperCase().includes(word)).length
      if(index===0 && anchorScore(recognized.data.text)<3) {
        const sharp=(await import('sharp')).default
        let score=anchorScore(recognized.data.text)
        for(const angle of [90,180,270]) {
          const candidate=await sharp(image).rotate(angle,{background:'#ffffff'}).resize({width:1786,height:2526,fit:'fill'}).png().toBuffer()
          const attempt=await worker.recognize(candidate,{}, {text:true,tsv:true,blocks:true})
          const nextScore=anchorScore(attempt.data.text)
          if(nextScore>score){score=nextScore;recognized=attempt;image=candidate}
          if(score>=4)break
        }
      }
      const sharp=(await import('sharp')).default,metadata=await sharp(image).metadata()
      const words=[]
      for(const line of (recognized.data.tsv || '').split('\n').slice(1)) {
        const cells=line.split('\t')
        if(cells[0]!=='5' || !cells.slice(11).join('\t').trim())continue
        words.push({text:cells.slice(11).join('\t'),x:Number(cells[6])/metadata.width*FF03_PAGE.width,y:Number(cells[7])/metadata.height*FF03_PAGE.height,width:Number(cells[8])/metadata.width*FF03_PAGE.width,height:Number(cells[9])/metadata.height*FF03_PAGE.height,confidence:Number(cells[10])/100})
      }
      pages.push({words})
      if(index===0)marks=await markedCircles(image)
    }
  } finally {await worker.terminate()}
  const mapped=mapPositionedText(pages,{method:'local-ocr',selectionMarks:marks})
  mapped.errors.push({field:'document',message:'Local OCR is intended for printed text. Verify all handwritten entries, alignment and marked selections against the original.'})
  return {method:'local-ocr',...mapped}
}

async function azureOcr(buffer,mime,onProgress) {
  if(process.env.MEMBER_EXTERNAL_OCR_AUTHORIZED!=='true')throw new ApiError(503,'EXTERNAL_OCR_DISABLED','External document processing has not been authorised.')
  const endpoint=process.env.MEMBER_AZURE_ENDPOINT,key=process.env.MEMBER_AZURE_KEY
  if(!endpoint || !key)throw new ApiError(503,'EXTERNAL_OCR_CONFIGURATION','Configure the Azure endpoint and key before enabling external OCR.')
  const url=new URL('/documentintelligence/documentModels/prebuilt-layout:analyze?api-version=2024-11-30',endpoint)
  if(url.protocol!=='https:' || !/\.cognitiveservices\.azure\.com$/.test(url.hostname))throw new ApiError(503,'EXTERNAL_OCR_CONFIGURATION','Use the HTTPS endpoint of your Azure Document Intelligence resource.')
  const response=await fetch(url,{method:'POST',headers:{'Ocp-Apim-Subscription-Key':key,'Content-Type':mime},body:buffer,signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw new ApiError(502,'EXTERNAL_OCR_FAILED','Azure could not start document recognition. The original remains available for manual review.')
  const operation=response.headers.get('operation-location')
  if(!operation || new URL(operation).origin!==url.origin)throw new ApiError(502,'EXTERNAL_OCR_FAILED','The external OCR response could not be verified.')
  let result
  for(let attempt=0;attempt<120;attempt++) {
    await new Promise(resolve=>setTimeout(resolve,1500))
    await onProgress?.('Recognising document with the authorised handwriting provider')
    const status=await fetch(operation,{headers:{'Ocp-Apim-Subscription-Key':key},signal:AbortSignal.timeout(15000)})
    if(!status.ok)throw new ApiError(502,'EXTERNAL_OCR_FAILED','External recognition could not be retrieved.')
    result=await status.json()
    if(result.status==='succeeded')break
    if(result.status==='failed')throw new ApiError(502,'EXTERNAL_OCR_FAILED','External recognition failed. Review the document manually.')
  }
  if(result?.status!=='succeeded')throw new ApiError(504,'EXTERNAL_OCR_TIMEOUT','Document recognition timed out. You may retry or review manually.')
  const pages=(result.analyzeResult.pages || []).map(page=>({words:(page.words || []).map(word=>{
    const xs=word.polygon.filter((_,index)=>index%2===0),ys=word.polygon.filter((_,index)=>index%2===1)
    return {text:word.content,x:Math.min(...xs)/page.width*FF03_PAGE.width,y:Math.min(...ys)/page.height*FF03_PAGE.height,width:(Math.max(...xs)-Math.min(...xs))/page.width*FF03_PAGE.width,height:(Math.max(...ys)-Math.min(...ys))/page.height*FF03_PAGE.height,confidence:word.confidence}
  })}))
  const marks={}
  const first=result.analyzeResult.pages?.[0]
  if(first)for(const [field,options] of Object.entries(FF03_CHOICES))marks[field]=options.filter(([,x,y])=>(first.selectionMarks || []).some(mark=>{
    if(mark.state!=='selected')return false
    const xs=mark.polygon.filter((_,index)=>index%2===0),ys=mark.polygon.filter((_,index)=>index%2===1)
    const mx=xs.reduce((a,b)=>a+b,0)/xs.length/first.width*FF03_PAGE.width,my=ys.reduce((a,b)=>a+b,0)/ys.length/first.height*FF03_PAGE.height
    return Math.abs(mx-(x+3.5))<12 && Math.abs(my-(y+3.5))<12
  })).map(([value])=>value)
  return {method:'azure-layout',...mapPositionedText(pages,{method:'azure-layout',selectionMarks:marks})}
}

export async function extractMembershipDocument(buffer,mime,{rotation=0,onProgress}={}) {
  await onProgress?.('Inspecting document fields')
  if(mime==='application/pdf') {
    const fields=await directFields(buffer)
    if(fields)return fields
    await onProgress?.('Reading positioned PDF text')
    const text=await digitalText(buffer)
    if(text)return text
  }
  const provider=process.env.MEMBER_OCR_PROVIDER || 'local'
  if(provider==='azure')return azureOcr(buffer,mime,onProgress)
  if(provider==='manual')return {method:'manual',raw:emptyExtraction(),information:emptyExtraction(),confidence:{},regions:{},errors:[{field:'document',message:'Automatic OCR is disabled. Enter and verify the information from the original document.'}]}
  if(provider!=='local')throw new ApiError(503,'OCR_CONFIGURATION','Choose local, azure or manual document extraction.')
  return localOcr(buffer,mime,rotation,onProgress)
}
