import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ApiError } from '../middleware/errors.js'

export const FF03_PAGE = { width: 595.276, height: 841.89, margin: 34, officeRows: 9, commentLines: 5 }
// Top-left coordinates are shared with text and OCR extraction.
export const FF03_REGIONS = {
  surname: [87,169,183,22], givenNames: [354,169,207,22],
  maidenName: [105,201,165,22], placeOfBirth: [353,201,208,22],
  dateOfBirth: [99,233,77,22], occupation: [99,265,171,22], education: [339,265,222,22],
  priorChurchAffiliation: [34,334,527,23], dateOfBaptism: [122,367,148,22], baptizedBy: [348,367,213,22],
  dateOfAcceptance: [134,400,136,22], dateAcceptedInLocalChurch: [433,400,128,22],
  dateLeftLocalChurch: [144,433,126,22], commentsObservations: [34,698,527,82],
}
export const FF03_CHOICES = {
  gender: [['Male',185,241],['Female',230,241]],
  maritalStatus: [['Single',287,241],['Married',339,241],['Widowed',402,241],['Divorced',474,241]],
  reasonForLeaving: [['Transfer',285,441],['Disfellowship',347,441],['Resignation',439,441],['Death',521,441]],
}
export const officeRegions = index => [[34,493 + index * 20,203,19],[248,493 + index * 20,125,19],[384,493 + index * 20,82,19],[477,493 + index * 20,84,19]]

function dateText(value) {
  if (!value) return ''
  const date = String(value).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-').reverse().join('/') : ''
}

export async function pdfDependencies() {
  try { return await import('pdf-lib') }
  catch { throw new ApiError(503, 'PDF_DEPENDENCIES_MISSING', 'PDF generation requires the documented backend PDF dependencies to be installed.') }
}

export async function generateMemberPdf({ member = null, organization = 'Chiraa District SDA', church = '' } = {}) {
  const { PDFDocument, StandardFonts, rgb } = await pdfDependencies()
  const document = await PDFDocument.create()
  document.setTitle('FF03 - Member Record')
  document.setAuthor(organization)
  document.setSubject('Confidential membership record')
  let font = await document.embedFont(StandardFonts.Helvetica)
  let bold = await document.embedFont(StandardFonts.HelveticaBold)
  const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
  try {
    const fontkit = (await import('@pdf-lib/fontkit')).default
    document.registerFontkit(fontkit)
    font = await document.embedFont(await fs.readFile(process.env.MEMBER_PDF_FONT_PATH || path.join(packageRoot, 'node_modules/pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf')), { subset: true })
    bold = font
  } catch { /* PDF standard Helvetica is a reliably available Base-14 fallback. */ }
  const { width, height, margin } = FF03_PAGE
  const black = rgb(0,0,0), grey = rgb(0.35,0.35,0.35)
  const form = document.getForm()
  const page = document.addPage([width,height])
  const text = (target, value, x, top, size = 10.3, strong = false, options = {}) => target.drawText(String(value || ''), { x, y: height - top - size, size, font: strong ? bold : font, color: black, ...options })
  const line = (target, x, top, length) => target.drawLine({ start: { x, y: height-top }, end: { x: x+length, y: height-top }, thickness: 0.55, color: grey })
  const centered = (target, value, top, size, strong = false) => {
    const selectedFont = strong ? bold : font
    const actual = Math.min(size, (width - 2*margin - 85) / Math.max(1, selectedFont.widthOfTextAtSize(value, 1)))
    text(target,value,(width-selectedFont.widthOfTextAtSize(value,actual))/2,top,actual,strong)
  }
  const wrap = (value, maxWidth, size) => {
    const output = []
    for (const paragraph of String(value || '').split(/\r?\n/)) {
      let current = ''
      for (const word of paragraph.split(/\s+/)) {
        if (font.widthOfTextAtSize(`${current} ${word}`.trim(),size) <= maxWidth) current = `${current} ${word}`.trim()
        else {
          if (current) output.push(current)
          current = ''
          for (const char of word) { if (font.widthOfTextAtSize(current+char,size)>maxWidth) { output.push(current); current='' } current+=char }
        }
      }
      output.push(current)
    }
    return output
  }
  page.drawRectangle({ x: margin, y:height-98, width:width-2*margin, height:70, color:rgb(0.92,0.92,0.92) })
  try {
    const logoBytes = await fs.readFile(path.resolve(packageRoot, '../frontend/public/logos/Church logo.png'))
    const sharp = (await import('sharp')).default
    const logo = await document.embedPng(await sharp(logoBytes).grayscale().png().toBuffer())
    page.drawImage(logo,{x:margin+8,y:height-87,width:49,height:49})
  } catch { /* The form remains usable if branding assets are not deployed with the API. */ }
  centered(page,'SEVENTH-DAY ADVENTIST CHURCH',39,12,true)
  centered(page,organization.toUpperCase(),57,11,true)
  centered(page,church || 'LOCAL CHURCH: __________________________',76,10)
  centered(page,'MEMBER RECORD',111,14,true)
  centered(page,'(KEPT IN LOCAL CHURCH)',130,9.5)
  text(page,'PERSONAL DETAILS',margin,151,10.5,true)
  const labels = { surname:['Surname',34,176], givenNames:['Given Name(s)',282,176], maidenName:['Maiden Name',34,208], placeOfBirth:['Place of Birth',282,208], dateOfBirth:['Date of Birth',34,240], occupation:['Occupation',34,272], education:['Education',282,272], dateOfBaptism:['Date of Baptism',34,374], baptizedBy:['Baptized by',282,374], dateOfAcceptance:['Date of Acceptance',34,407], dateAcceptedInLocalChurch:['Date Accepted in Local Church',282,407], dateLeftLocalChurch:['Date Left Local Church',34,440] }
  const continuations = []
  const addField = (name, region, value, target = page, multiline = false) => {
    const [x,top,w,h] = region
    const field = form.createTextField(name)
    if (multiline) field.enableMultiline()
    field.addToPage(target,{x,y:height-top-h,width:w,height:h,borderWidth:0,borderColor:undefined,font,textColor:black,backgroundColor:undefined})
    field.setFontSize(9.5)
    if (value) {
      const lines = wrap(value,w-5,9.5)
      const capacity = multiline ? Math.max(1,Math.floor(h/15)) : 1
      field.setText(lines.slice(0,capacity).join('\n'))
      if (lines.length>capacity) continuations.push({ heading: name.replace(/[A-Z]/g,letter=>` ${letter}`).replace(/_/g,' '), lines: lines.slice(capacity) })
    }
    return field
  }
  for (const [key,[label,x,top]] of Object.entries(labels)) {
    const region = FF03_REGIONS[key]
    text(page,label,x,top,key==='dateAcceptedInLocalChurch'?9:10.3)
    addField(key,region,member ? (key.startsWith('date') ? dateText(member[key]) : member[key] || '') : '')
    line(page,region[0],region[1]+region[3],region[2])
  }
  for (const [key,options] of Object.entries(FF03_CHOICES)) {
    const radio = form.createRadioGroup(key)
    for (const [label,x,top] of options) {
      radio.addOptionToPage(label,page,{x,y:height-top-7,width:7,height:7,borderWidth:0.7,borderColor:black,backgroundColor:rgb(1,1,1),textColor:black})
      text(page,label,x+10,top-2,key==='reasonForLeaving'?8.1:9.1)
    }
    if (member?.[key] && options.some(([label])=>label===member[key])) radio.select(member[key])
  }
  text(page,'CHURCH MEMBERSHIP/OFFICES',margin,306,10.5,true)
  text(page,'Prior Church Affiliation',margin,328)
  addField('priorChurchAffiliation',FF03_REGIONS.priorChurchAffiliation,member?.priorChurchAffiliation)
  line(page,margin,357,width-2*margin)
  const officeHeadings = ['Church Offices Held','Place','Date: From','To']
  officeRegions(0).forEach(([x,,w],index)=>{text(page,officeHeadings[index],x,478,10,true);line(page,x,491,w)})
  const offices = member?.churchOfficesHeld || []
  for(let index=0;index<9;index++) {
    const office=offices[index] || {}
    officeRegions(index).forEach((region,column)=>{
      const key=['office','place','dateFrom','dateTo'][column]
      addField(`office_${index}_${key}`,region,key.startsWith('date')?dateText(office[key]):office[key])
      line(page,region[0],region[1]+region[3],region[2])
    })
  }
  text(page,'COMMENTS/OBSERVATIONS',margin,688,10.5,true)
  addField('commentsObservations',FF03_REGIONS.commentsObservations,member?.commentsObservations || member?.notes,page,true)
  for(let index=0;index<5;index++) line(page,margin,714+index*16,width-2*margin)
  const footer = target => {target.drawRectangle({x:margin,y:height-824,width:104,height:16,color:black});text(target,'FF03 - FORM 3',margin+7,811,9,true,{color:rgb(1,1,1)})}
  footer(page)
  let continuationPage, y=0
  const nextPage = () => {continuationPage=document.addPage([width,height]);centered(continuationPage,'MEMBER RECORD - CONTINUATION',32,12,true);text(continuationPage,member?.membershipId || '',margin,54,9);footer(continuationPage);y=86;return continuationPage}
  for(const office of offices.slice(9)) continuations.push({heading:'Additional church office',lines:wrap(`${office.office || ''} | ${office.place || ''} | ${dateText(office.dateFrom)} - ${dateText(office.dateTo)}`,width-2*margin,10.3)})
  for(const section of continuations) {
    if(!continuationPage || y>740) nextPage()
    text(continuationPage,section.heading.toUpperCase(),margin,y,10,true);y+=20
    for(const value of section.lines) {if(y>785)nextPage();text(continuationPage,value,margin,y,10.3);y+=16}
    y+=12
  }
  form.updateFieldAppearances(font)
  if (member) form.flatten()
  return Buffer.from(await document.save())
}
