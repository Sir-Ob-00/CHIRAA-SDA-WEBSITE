import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pdfDependencies } from './pdf.js'
import { ApiError } from '../middleware/errors.js'

export async function documentMetadata(buffer,mime) {
  if(mime==='application/pdf') {
    const {PDFDocument}=await pdfDependencies(),pdf=await PDFDocument.load(buffer,{updateMetadata:false})
    return {pageCount:pdf.getPageCount(),pages:pdf.getPages().map(page=>({width:page.getWidth(),height:page.getHeight()}))}
  }
  const sharp=(await import('sharp')).default,{info}=await sharp(buffer,{limitInputPixels:40000000}).rotate().toBuffer({resolveWithObject:true})
  return {pageCount:1,pages:[{width:info.width,height:info.height}]}
}

export async function renderDocumentPage(buffer,mime,index=1) {
  if(!Number.isInteger(index)||index<1)throw new ApiError(422,'INVALID_PAGE','Choose a valid document page.')
  if(mime!=='application/pdf') {
    if(index!==1)throw new ApiError(404,'NOT_FOUND','Document page not found.')
    const sharp=(await import('sharp')).default
    return sharp(buffer,{limitInputPixels:40000000}).rotate().resize({width:1800,height:2600,fit:'inside',withoutEnlargement:true}).png().toBuffer()
  }
  const canvasModule=await import('@napi-rs/canvas')
  for(const key of ['DOMMatrix','ImageData','Path2D'])globalThis[key] ||= canvasModule[key]
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs')
  const packageRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
  const pdf=await pdfjs.getDocument({data:new Uint8Array(buffer),isEvalSupported:false,standardFontDataUrl:path.join(packageRoot,'node_modules/pdfjs-dist/standard_fonts/').replaceAll('\\','/')}).promise
  try {
    if(index>pdf.numPages)throw new ApiError(404,'NOT_FOUND','Document page not found.')
    const page=await pdf.getPage(index),original=page.getViewport({scale:1}),scale=Math.min(2.5,1800/original.width,2600/original.height),viewport=page.getViewport({scale}),canvas=canvasModule.createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    return canvas.toBuffer('image/png')
  } finally {await pdf.loadingTask.destroy()}
}
