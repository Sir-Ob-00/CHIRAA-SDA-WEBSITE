import fs from 'node:fs/promises'
import path from 'node:path'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { cloudinary, cloudinaryConfigured } from '../config/cloudinary.js'
import { env } from '../config/env.js'
import { ApiError } from '../middleware/errors.js'

const root = path.resolve(process.env.MEMBER_DOCUMENT_DIRECTORY || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../var/membership-documents'))
let keyPromise
async function encryptionKey() {
  if (!keyPromise) keyPromise = (async () => {
    if (process.env.MEMBER_DOCUMENT_ENCRYPTION_KEY) {
      const key = Buffer.from(process.env.MEMBER_DOCUMENT_ENCRYPTION_KEY, 'base64')
      if (key.length !== 32) throw new ApiError(503, 'STORAGE_CONFIGURATION', 'Membership document encryption requires a 32-byte base64 key.')
      return key
    }
    if (env.nodeEnv === 'production') throw new ApiError(503, 'STORAGE_CONFIGURATION', 'Configure MEMBER_DOCUMENT_ENCRYPTION_KEY before uploading membership documents.')
    await fs.mkdir(root, { recursive: true, mode: 0o700 })
    const keyFile = path.join(root, '.development-key')
    try { await fs.writeFile(keyFile,randomBytes(32),{flag:'wx',mode:0o600}) } catch(error) { if(error.code!=='EEXIST')throw error }
    return fs.readFile(keyFile)
  })().catch(error => {keyPromise=null;throw error})
  return keyPromise
}

async function encrypt(buffer) {
  const iv = randomBytes(12), cipher=createCipheriv('aes-256-gcm',await encryptionKey(),iv)
  const encrypted=Buffer.concat([cipher.update(buffer),cipher.final()])
  return Buffer.concat([Buffer.from('FF03ENC1'),iv,cipher.getAuthTag(),encrypted])
}
async function decrypt(buffer) {
  if(buffer.subarray(0,8).toString()!=='FF03ENC1')throw new ApiError(500,'DOCUMENT_CORRUPT','The stored document could not be verified.')
  const decipher=createDecipheriv('aes-256-gcm',await encryptionKey(),buffer.subarray(8,20))
  decipher.setAuthTag(buffer.subarray(20,36))
  return Buffer.concat([decipher.update(buffer.subarray(36)),decipher.final()])
}
function localPath(identifier) {
  if(!/^[0-9a-f-]{36}\.bin$/i.test(identifier))throw new ApiError(404,'NOT_FOUND','Document not found.')
  const target=path.resolve(root,identifier)
  if(!target.startsWith(root+path.sep))throw new ApiError(403,'FORBIDDEN','Invalid document location.')
  return target
}
export const documentHash = buffer => createHash('sha256').update(buffer).digest('hex')
export function safeFilename(name) {return path.basename(String(name || 'membership-form')).replace(/[\x00-\x1f\x7f"\\/]/g,'_').slice(0,180) || 'membership-form'}

export async function validateDocument(buffer, declaredType) {
  const maxBytes=Number(process.env.MEMBER_DOCUMENT_MAX_MB || 20)*1024*1024
  if(!buffer?.length || buffer.length>maxBytes)throw new ApiError(413,'DOCUMENT_SIZE',`Choose a non-empty document of ${Math.floor(maxBytes/1024/1024)} MB or smaller.`)
  const {fileTypeFromBuffer}=await import('file-type')
  let detected
  try {detected=await fileTypeFromBuffer(buffer)} catch {throw new ApiError(422,'UNSUPPORTED_DOCUMENT','The document is truncated or its file signature could not be recognised.')}
  if(!detected || !['application/pdf','image/jpeg','image/png'].includes(detected.mime) || (declaredType && declaredType!==detected.mime && declaredType!=='application/octet-stream'))throw new ApiError(422,'UNSUPPORTED_DOCUMENT','The file signature must match a PDF, JPEG or PNG document.')
  if(detected.mime==='application/pdf') {
    const {pdfDependencies}=await import('./pdf.js')
    const {PDFDocument}=await pdfDependencies()
    let pdf
    try {pdf=await PDFDocument.load(buffer,{updateMetadata:false})}catch{throw new ApiError(422,'INVALID_PDF','Choose an unencrypted, readable PDF document.')}
    if(pdf.getPageCount()>Number(process.env.MEMBER_DOCUMENT_MAX_PAGES || 10))throw new ApiError(422,'DOCUMENT_PAGE_LIMIT','The document contains too many pages.')
    if(pdf.getPages().some(page=>page.getWidth()>3000||page.getHeight()>3000||page.getWidth()<50||page.getHeight()<50))throw new ApiError(422,'PDF_PAGE_SIZE','The PDF has unsupported page dimensions.')
    const {PDFDict,PDFName,PDFArray}=await pdfDependencies()
    const inspect=(object,depth=0)=>{
      if(depth>12)return
      if(object instanceof PDFDict)for(const [key,value]of object.entries()){
        const name=key.decodeText?.() || String(key)
        if(['JavaScript','JS','Launch','EmbeddedFiles','RichMedia','XFA'].includes(name))throw new ApiError(422,'ACTIVE_PDF_CONTENT','PDF scripts, embedded content and XFA forms are not permitted.')
        if(value instanceof PDFName&&['JavaScript','Launch'].includes(value.decodeText()))throw new ApiError(422,'ACTIVE_PDF_CONTENT','PDF active content is not permitted.')
        if(value instanceof PDFDict||value instanceof PDFArray)inspect(value,depth+1)
      }
      else if(object instanceof PDFArray)for(const value of object.asArray())if(value instanceof PDFDict||value instanceof PDFArray)inspect(value,depth+1)
    }
    for(const [,object]of pdf.context.enumerateIndirectObjects())inspect(object)
    const source=buffer.toString('latin1')
    if(/\/(?:JavaScript|JS|Launch|EmbeddedFiles|RichMedia)\b/.test(source))throw new ApiError(422,'ACTIVE_PDF_CONTENT','PDF scripts, embedded files and launch actions are not permitted.')
  } else {
    try {const sharp=(await import('sharp')).default;const metadata=await sharp(buffer,{limitInputPixels:40000000}).metadata();if(!metadata.width || !metadata.height)throw new Error('dimensions')}
    catch(error){if(error.code==='ERR_MODULE_NOT_FOUND')throw new ApiError(503,'IMAGE_DEPENDENCIES_MISSING','Install the documented image processing dependencies.');throw new ApiError(422,'INVALID_IMAGE','The image is damaged or exceeds the pixel limit.')}
  }
  return detected
}

export async function storeDocument(id, buffer) {
  const encrypted=await encrypt(buffer)
  const provider=process.env.MEMBER_DOCUMENT_STORAGE || 'local'
  if(provider==='cloudinary') {
    if(!cloudinaryConfigured)throw new ApiError(503,'STORAGE_CONFIGURATION','Private Cloudinary membership storage is not configured.')
    const publicId=`chiraa/membership-private/${id}.bin`
    const result=await new Promise((resolve,reject)=>cloudinary.uploader.upload_stream({public_id:publicId,resource_type:'raw',type:'authenticated',overwrite:false,use_filename:false,unique_filename:false},(error,value)=>error?reject(error):resolve(value)).end(encrypted))
    return {provider,identifier:result.public_id}
  }
  if(provider!=='local')throw new ApiError(503,'STORAGE_CONFIGURATION','Choose local or cloudinary membership document storage.')
  await fs.mkdir(root,{recursive:true,mode:0o700})
  const identifier=`${id}.bin`
  await fs.writeFile(localPath(identifier),encrypted,{flag:'wx',mode:0o600})
  return {provider,identifier}
}

export async function readDocument(document) {
  let buffer
  if(document.storage_provider==='cloudinary') {
    const url=cloudinary.url(document.storage_identifier,{resource_type:'raw',type:'authenticated',sign_url:true,secure:true})
    const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
    if(!response.ok)throw new ApiError(502,'DOCUMENT_DELIVERY','The private document could not be retrieved.')
    buffer=Buffer.from(await response.arrayBuffer())
  } else buffer=await fs.readFile(localPath(document.storage_identifier))
  const plain=await decrypt(buffer)
  if(documentHash(plain)!==document.file_hash)throw new ApiError(500,'DOCUMENT_CORRUPT','Document integrity verification failed.')
  return plain
}
export async function removeStoredDocument(provider,identifier) {
  if(provider==='cloudinary')await cloudinary.uploader.destroy(identifier,{resource_type:'raw',type:'authenticated',invalidate:true})
  else await fs.unlink(localPath(identifier)).catch(error=>{if(error.code!=='ENOENT')throw error})
}
