import express from 'express'
import multer from 'multer'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { pagination, listMeta } from '../utils/pagination.js'
import { setRevision, requireIfMatch } from '../utils/etag.js'
import { assertMembershipScope, membershipAudit, requireMembership, validateCongregation } from './access.js'
import { getMember, hydrateMember, saveMember } from './members.js'
import { findDuplicates } from './duplicates.js'
import { generateMemberPdf } from './pdf.js'
import { getImport, reviewImport, uploadMembershipImport } from './imports.js'
import { readDocument, safeFilename } from './storage.js'
import { toCamel, textFields, dateFields, selections, snake } from './fields.js'
import { documentMetadata, renderDocumentPage } from './preview.js'
import { deleteMember } from './deletion.js'

export const memberRecordsRouter=express.Router()
memberRecordsRouter.use(requireMembership,(req,res,next)=>{req.idempotencyKey=req.get('Idempotency-Key');res.set('Cache-Control','private, no-store');next()})
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:Number(process.env.MEMBER_DOCUMENT_MAX_MB || 20)*1024*1024,files:1,fields:4}})

memberRecordsRouter.get('/forms/blank.pdf',asyncHandler(async(req,res)=>{
  const churchId=req.query.churchId || req.assignment.church_id
  const church=churchId?await validateCongregation(pool,req,churchId):null
  const settings=await pool.query('SELECT district_label FROM settings WHERE id=1')
  const bytes=await generateMemberPdf({organization:settings.rows[0]?.district_label,church:church?.name})
  await membershipAudit(pool,req,'Blank member record downloaded','Membership form','FF03',churchId || null)
  res.set({'Content-Type':'application/pdf','Content-Disposition':`${req.query.inline==='true'?'inline':'attachment'}; filename="FF03-Member-Record-Blank.pdf"`}).send(bytes)
}))

memberRecordsRouter.post('/duplicates',asyncHandler(async(req,res)=>{
  const input=z.object({surname:z.string().optional().nullable(),givenNames:z.string().optional().nullable(),name:z.string().optional().nullable(),membershipId:z.string().optional().nullable(),dateOfBirth:z.string().optional().nullable(),email:z.string().optional().nullable(),phone:z.string().optional().nullable(),churchId:z.string().optional(),excludeId:z.string().optional()}).parse(req.body)
    if(input.dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(input.dateOfBirth) || Number.isNaN(Date.parse(input.dateOfBirth)) || new Date(input.dateOfBirth).toISOString().slice(0,10)!==input.dateOfBirth))throw new ApiError(422,'VALIDATION_ERROR','Use a valid ISO birth date for duplicate checking.')
  res.json({data:toCamel(await findDuplicates(pool,req,input,input.excludeId))})
}))

memberRecordsRouter.get('/imports',asyncHandler(async(req,res)=>{
  const {pageSize,offset}=pagination(req),params=[],conditions=[]
  const add=(clause,value)=>{params.push(value);conditions.push(clause.replace('?',`$${params.length}`))}
  if(req.assignment.role==='local-church-clerk')add('j.church_id=?',req.assignment.church_id)
  if(req.query.churchId){assertMembershipScope(req,req.query.churchId);add('j.church_id=?',req.query.churchId)}
  if(req.query.status)add('j.status=?',req.query.status)
  if(req.query.search)add("(d.original_filename ILIKE ? OR j.id ILIKE ? OR coalesce(j.corrected_information->>'surname',j.extracted_information->>'surname','') ILIKE ?)",`%${req.query.search}%`)
  // One search parameter is deliberately reused for all three predicates.
  if(req.query.search)conditions[conditions.length-1]=conditions.at(-1).replaceAll('?',`$${params.length}`)
  for(const [query,operator]of [['from','>='],['to','<=']])if(req.query[query]){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(req.query[query]))throw new ApiError(422,'VALIDATION_ERROR','Use calendar dates for import filtering.')
    add(`j.created_at::date ${operator} ?::date`,req.query[query])
  }
  const where=conditions.length?`WHERE ${conditions.join(' AND ')}`:''
  const join='FROM membership_import_jobs j LEFT JOIN membership_documents d ON d.id=j.document_id JOIN congregations c ON c.id=j.church_id LEFT JOIN officers o ON o.id=j.uploaded_by'
  const count=await pool.query(`SELECT count(*) ${join} ${where}`,params)
  const result=await pool.query(`SELECT j.id,j.church_id,j.status,j.processing_message,j.member_id,j.extraction_method,j.created_at,j.reviewed_at,j.uploaded_by,d.original_filename,c.name church_name,o.name uploaded_by_name,coalesce(j.corrected_information->>'givenNames',j.extracted_information->>'givenNames','') given_names,coalesce(j.corrected_information->>'surname',j.extracted_information->>'surname','') surname ${join} ${where} ORDER BY j.created_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,pageSize,offset])
  res.json({data:toCamel(result.rows),meta:listMeta(req,Number(count.rows[0].count))})
}))

memberRecordsRouter.post('/imports',(req,res,next)=>upload.single('file')(req,res,error=>next(error?.code==='LIMIT_FILE_SIZE'?new ApiError(413,'DOCUMENT_SIZE','The document exceeds the configured upload size.'):error)),asyncHandler(async(req,res)=>{
  const churchId=z.string().min(1).parse(req.body.churchId || req.assignment.church_id)
    const rotation=z.coerce.number().pipe(z.union([z.literal(0),z.literal(90),z.literal(180),z.literal(270)])).parse(req.body.rotation || 0)
    const result=await uploadMembershipImport(req,req.file,churchId,rotation)
  res.status(result.reused?200:201).json({data:result})
}))
memberRecordsRouter.get('/imports/:importId',asyncHandler(async(req,res)=>{const job=await getImport(pool,req,req.params.importId);setRevision(res,job.revision);res.json({data:toCamel(job)})}))
memberRecordsRouter.post('/imports/:importId/process',asyncHandler(async(req,res)=>{
  const body=z.object({rotation:z.union([z.literal(0),z.literal(90),z.literal(180),z.literal(270)]).default(0)}).parse(req.body)
  const result=await withTransaction(async client=>{
    const job=await getImport(client,req,req.params.importId,{lock:true})
    if(['Completed','Cancelled'].includes(job.status))throw new ApiError(409,'IMPORT_FINALIZED','This import has already been completed or cancelled.')
    if(job.status==='Processing')return job
    await client.query("UPDATE membership_import_jobs SET status='Uploaded',rotation=$1,attempts=0,processing_message='Queued for extraction',lease_token=NULL,locked_until=NULL,updated_at=NOW(),revision=revision+1 WHERE id=$2",[body.rotation,job.id])
    return getImport(client,req,job.id)
  })
  res.status(202).json({data:toCamel(result)})
}))
memberRecordsRouter.post('/imports/:importId/manual',asyncHandler(async(req,res)=>{
  const result=await withTransaction(async client=>{
    const job=await getImport(client,req,req.params.importId,{lock:true})
    if(['Completed','Cancelled'].includes(job.status))throw new ApiError(409,'IMPORT_FINALIZED','This import has already been completed or cancelled.')
    await client.query("UPDATE membership_import_jobs SET status='Draft',extraction_method='manual',processing_message='Manual review',lease_token=NULL,locked_until=NULL,updated_at=NOW(),revision=revision+1 WHERE id=$1",[job.id])
    return getImport(client,req,job.id)
  })
  res.json({data:toCamel(result)})
}))
for(const action of ['review','draft','confirm'])memberRecordsRouter.post(`/imports/:importId/${action}`,asyncHandler(async(req,res)=>{
  const value=await reviewImport(req,req.params.importId,req.body,{draft:action==='draft',confirm:action==='confirm'})
  setRevision(res,value.revision);res.json({data:value})
}))
memberRecordsRouter.post('/imports/:importId/cancel',asyncHandler(async(req,res)=>{
  const result=await withTransaction(async client=>{
    const job=await getImport(client,req,req.params.importId,{lock:true})
    if(job.status==='Completed')throw new ApiError(409,'IMPORT_COMPLETED','A registered member cannot be cancelled through its import.')
    await client.query("UPDATE membership_import_jobs SET status='Cancelled',processing_message='Cancelled by officer',lease_token=NULL,locked_until=NULL,updated_at=NOW(),revision=revision+1 WHERE id=$1",[job.id])
    await membershipAudit(client,req,'Import cancelled','Membership import',job.id,job.church_id)
    return getImport(client,req,job.id)
  });res.json({data:toCamel(result)})
}))

for(const suffix of ['/metadata','/pages/:page.png'])memberRecordsRouter.get(`/documents/:documentId${suffix}`,asyncHandler(async(req,res)=>{
  const result=await pool.query('SELECT * FROM membership_documents WHERE id=$1 AND deleted_at IS NULL',[req.params.documentId])
  if(!result.rowCount)throw new ApiError(404,'NOT_FOUND','Document not found.')
  const document=result.rows[0];assertMembershipScope(req,document.church_id)
  const bytes=await readDocument(document)
  if(suffix==='/metadata') {
    await membershipAudit(pool,req,'Original document accessed','Membership document',document.id,document.church_id,{memberId:document.member_id,preview:true})
    return res.json({data:{...(await documentMetadata(bytes,document.mime_type)),filename:document.original_filename,mimeType:document.mime_type}})
  }
  const image=await renderDocumentPage(bytes,document.mime_type,Number(req.params.page))
  res.type('png').send(image)
}))

memberRecordsRouter.get('/documents/:documentId',asyncHandler(async(req,res)=>{
  const result=await pool.query('SELECT * FROM membership_documents WHERE id=$1 AND deleted_at IS NULL',[req.params.documentId])
  if(!result.rowCount)throw new ApiError(404,'NOT_FOUND','Document not found.')
  const document=result.rows[0];assertMembershipScope(req,document.church_id)
  const bytes=await readDocument(document)
  await membershipAudit(pool,req,'Original document accessed','Membership document',document.id,document.church_id,{memberId:document.member_id})
  res.set({'Content-Type':document.mime_type,'Content-Disposition':`inline; filename*=UTF-8''${encodeURIComponent(safeFilename(document.original_filename))}`,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'self'; sandbox"}).send(bytes)
}))

async function listQuery(req,{exporting=false}={}) {
  const params=[],filters=[]
  const add=(sql,value)=>{params.push(value);filters.push(sql.replace('?',`$${params.length}`))}
  if(req.assignment.role==='local-church-clerk')add('church_id=?',req.assignment.church_id)
  if(req.query.churchId){assertMembershipScope(req,req.query.churchId);add('church_id=?',req.query.churchId)}
  for(const [query,column]of [['departmentId','department_id'],['status','status'],['registrationState','registration_state']])if(req.query[query])add(`${column}=?`,req.query[query])
  if(req.query.search){params.push(`%${req.query.search}%`);filters.push(`(name ILIKE $${params.length} OR membership_id ILIKE $${params.length} OR email ILIKE $${params.length} OR phone ILIKE $${params.length})`)}
  filters.push(req.query.archived==='true'?'archived_at IS NOT NULL':'archived_at IS NULL')
  const where=`WHERE ${filters.join(' AND ')}`
  const count=await pool.query(`SELECT count(*) FROM members ${where}`,params)
  const {pageSize,offset}=pagination(req)
  const sql=`SELECT * FROM members ${where} ORDER BY name${exporting?'':` LIMIT $${params.length+1} OFFSET $${params.length+2}`}`
  const result=await pool.query(sql,exporting?params:[...params,pageSize,offset])
  return {rows:result.rows,total:Number(count.rows[0].count)}
}
memberRecordsRouter.get('/export.csv',asyncHandler(async(req,res)=>{
  const {rows}=await listQuery(req,{exporting:true})
    const columns=[...new Set([...textFields,...dateFields,...Object.keys(selections)].map(snake).concat(['name','email','church_id','department_id','status','registration_state','notes','emergency_contact','church_offices_held']))]
    if(rows.length) {
      const offices=await pool.query('SELECT * FROM member_office_history WHERE member_id=ANY($1::text[]) AND removed_at IS NULL ORDER BY position,created_at',[rows.map(row=>row.id)])
      const grouped=new Map()
      for(const office of offices.rows){if(!grouped.has(office.member_id))grouped.set(office.member_id,[]);grouped.get(office.member_id).push(office)}
      for(const row of rows){row.church_offices_held=JSON.stringify(grouped.get(row.id) || []);row.emergency_contact=JSON.stringify(row.emergency_contact || {})}
    }
  const cell=value=>{let text=value instanceof Date?value.toISOString().slice(0,10):String(value??'');if(/^[=+@\-\t\r]/.test(text))text=`'${text}`;return `"${text.replaceAll('"','""')}"`}
  const csv=[columns.map(cell).join(','),...rows.map(row=>columns.map(column=>cell(row[column])).join(','))].join('\r\n')
  await membershipAudit(pool,req,'Members exported','Member export','CSV',req.query.churchId || req.assignment.church_id || null,{count:rows.length})
  res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="Membership-Register.csv"'}).send(`\uFEFF${csv}`)
}))
memberRecordsRouter.get('/',asyncHandler(async(req,res)=>{const result=await listQuery(req);res.json({data:result.rows,meta:listMeta(req,result.total)})}))
memberRecordsRouter.post('/',asyncHandler(async(req,res)=>{const member=await withTransaction(client=>saveMember(client,req,req.body,{draft:req.body.registrationState==='Draft'}));setRevision(res,member.revision);res.status(201).set('Location',`/api/v1/members/${member.id}`).json({data:member})}))
memberRecordsRouter.patch('/:memberId',asyncHandler(async(req,res)=>{const member=await withTransaction(client=>saveMember(client,req,req.body,{id:req.params.memberId,draft:req.body.registrationState==='Draft'}));setRevision(res,member.revision);res.json({data:member})}))
memberRecordsRouter.get('/:memberId/record.pdf',asyncHandler(async(req,res)=>{
  const row=await getMember(pool,req,req.params.memberId),member=await hydrateMember(pool,row)
  const church=await validateCongregation(pool,req,row.church_id),settings=await pool.query('SELECT district_label FROM settings WHERE id=1')
  const bytes=await generateMemberPdf({member,church:church.name,organization:settings.rows[0]?.district_label})
  await membershipAudit(pool,req,'Member record downloaded','Member',member.id,row.church_id)
  res.set({'Content-Type':'application/pdf','Content-Disposition':`${req.query.inline==='true'?'inline':'attachment'}; filename="FF03-Member-Record-${String(member.membershipId || member.id).replace(/[^a-zA-Z0-9_-]/g,'_')}.pdf"`}).send(bytes)
}))
memberRecordsRouter.delete('/:memberId',asyncHandler(async(req,res)=>{
  await withTransaction(client=>deleteMember(client,req,req.params.memberId))
  res.status(204).end()
}))
for(const action of ['archive','restore'])memberRecordsRouter.post(`/:memberId/${action}`,asyncHandler(async(req,res)=>{
  const reason=z.string().trim().min(1).max(2000).parse(req.body.reason)
  const member=await withTransaction(async client=>{
    const row=await getMember(client,req,req.params.memberId,{lock:true});requireIfMatch(req,row.revision)
    const updated=await client.query(`UPDATE members SET archived_at=${action==='archive'?'NOW()':'NULL'},updated_by=$1,updated_at=NOW(),revision=revision+1 WHERE id=$2 RETURNING *`,[req.auth.officerId,row.id])
    await client.query('INSERT INTO membership_history (member_id,church_id,event_type,reason,recorded_by) VALUES ($1,$2,$3,$4,$5)',[row.id,row.church_id,action==='archive'?'Archived':'Restored',reason,req.auth.officerId])
    await membershipAudit(client,req,action==='archive'?'Member archived':'Member restored','Member',row.id,row.church_id)
    return hydrateMember(client,updated.rows[0])
  });setRevision(res,member.revision);res.json({data:member})
}))
memberRecordsRouter.get('/:memberId/offices',asyncHandler(async(req,res)=>{const member=await hydrateMember(pool,await getMember(pool,req,req.params.memberId));res.json({data:member.churchOfficesHeld})}))
for(const [method,route]of [['post','/:memberId/offices'],['patch','/:memberId/offices/:officeId'],['delete','/:memberId/offices/:officeId']])memberRecordsRouter[method](route,asyncHandler(async(req,res)=>{
  const value=await withTransaction(async client=>{
    const row=await getMember(client,req,req.params.memberId,{lock:true}),member=await hydrateMember(client,row),offices=member.churchOfficesHeld
    const index=offices.findIndex(office=>office.id===req.params.officeId)
    if(method!=='post'&&index<0)throw new ApiError(404,'NOT_FOUND','Office history entry not found.')
    if(method==='post')offices.push(req.body)
    else if(method==='delete')offices.splice(index,1)
    else offices[index]={...offices[index],...req.body,id:offices[index].id}
    return saveMember(client,req,{churchOfficesHeld:offices,allowDuplicate:true},{id:row.id})
  });res.status(method==='post'?201:200).json({data:value})
}))
memberRecordsRouter.get('/:memberId',asyncHandler(async(req,res)=>{const member=await hydrateMember(pool,await getMember(pool,req,req.params.memberId));setRevision(res,member.revision);res.json({data:member})}))
