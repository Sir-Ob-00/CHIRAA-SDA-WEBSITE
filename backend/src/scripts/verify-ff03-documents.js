import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateMemberPdf } from '../membership/pdf.js'
import { extractMembershipDocument } from '../membership/extraction.js'
import { PDFDocument } from 'pdf-lib'
import { createCanvas, DOMMatrix, ImageData, Path2D } from '@napi-rs/canvas'

const output=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../output/pdf')
await fs.mkdir(output,{recursive:true})
const blank=await generateMemberPdf({organization:'Chiraa District SDA',church:'Central Church'})
await fs.writeFile(path.join(output,'FF03-Member-Record-Blank.pdf'),blank)
const interactive=await PDFDocument.load(blank)
const form=interactive.getForm()
form.getTextField('surname').setText('Mensah')
form.getTextField('givenNames').setText('Test Ama')
form.getTextField('dateOfBirth').setText('21/04/1990')
form.getRadioGroup('gender').select('Female')
form.getTextField('office_0_office').setText('Church Clerk')
form.getTextField('office_0_place').setText('Central Church')
form.getTextField('office_0_dateFrom').setText('01/01/2025')
const filled=Buffer.from(await interactive.save())
await fs.writeFile(path.join(output,'FF03-Synthetic-Fillable.pdf'),filled)
const extracted=await extractMembershipDocument(filled,'application/pdf')
if(extracted.information.surname!=='Mensah' || extracted.information.givenNames!=='Test Ama')throw new Error('Fillable extraction did not round-trip')
const populated=await generateMemberPdf({organization:'Chiraa District SDA',church:'Central Church',member:{membershipId:'SYNTHETIC-FF03',surname:'Mensah',givenNames:'Test Ama',dateOfBirth:'1990-04-21',gender:'Female',maritalStatus:'Married',occupation:'Teacher',education:'Diploma',dateOfAcceptance:'2010-01-15',dateAcceptedInLocalChurch:'2012-02-16',churchOfficesHeld:Array.from({length:12},(_,index)=>({office:`Synthetic office ${index+1}`,place:'Central Church',dateFrom:'2020-01-01',dateTo:'2021-12-31'})),commentsObservations:Array.from({length:20},(_,index)=>`Synthetic observation ${index+1}: record retained for PDF verification only.`).join('\n')}})
await fs.writeFile(path.join(output,'FF03-Synthetic-Completed.pdf'),populated)
for(const [name,bytes] of [['blank',blank],['completed',populated]]) {
  for(const [key,value] of Object.entries({DOMMatrix,ImageData,Path2D}))globalThis[key] ||= value
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs')
  const pdf=await pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false}).promise
  for(let index=1;index<=pdf.numPages;index++) {
    const page=await pdf.getPage(index),viewport=page.getViewport({scale:1.5}),canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    await fs.writeFile(path.join(output,`FF03-${name}-${index}.png`),canvas.toBuffer('image/png'))
  }
  console.log(`${name}: ${pdf.numPages} A4 page(s)`)
  if(name==='blank'&&pdf.numPages!==1)throw new Error('Blank PDF must contain exactly one page')
  await pdf.loadingTask.destroy()
}
console.log('Synthetic fillable PDF extraction passed. PDF previews written to output/pdf.')
