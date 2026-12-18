import { notifyReport } from '../utils/notifications.js'
import { pastorDistrict,pastorResourceGuard } from '../utils/pastor-scope.js'
import express from 'express'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth, requireAssignment, registerScopeParameters } from '../middleware/auth.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { pagination, listMeta } from '../utils/pagination.js'
import { decimalToMinor, minorToDecimal } from '../utils/money.js'
import { setRevision, requireIfMatch } from '../utils/etag.js'
import { requireIdempotency, completeIdempotent, guardIdempotency } from '../middleware/idempotency.js'

export const treasuryRouter=express.Router()
treasuryRouter.use(authOptional,requireAuth,loadAssignment,requireAssignment)
registerScopeParameters(treasuryRouter)
treasuryRouter.use(pastorResourceGuard(['treasury']))

async function liveFigures(churchId,periodId){
  const entries=await pool.query('SELECT kind,amount_minor FROM treasury_entries WHERE church_id=$1 AND to_char(date,$$YYYY-MM$$)=$2',[churchId,periodId])
  let receipts=0,expenses=0,receiptCount=0,expenseCount=0
  for(const row of entries.rows){if(row.kind==='Receipt'){receipts+=Number(row.amount_minor);receiptCount++}else{expenses+=Number(row.amount_minor);expenseCount++}}
  const docs=await pool.query("SELECT count(*) FROM treasury_documents WHERE church_id=$1 AND period_id=$2",[churchId,periodId])
  return {receipts:minorToDecimal(receipts),expenses:minorToDecimal(expenses),balance:minorToDecimal(receipts-expenses),receiptCount,expenseCount,supportingDocuments:Number(docs.rows[0].count)}
}

treasuryRouter.get('/treasury/entries',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-treasurer') throw new ApiError(403,'FORBIDDEN','Treasury entries are local-treasurer only.')
  const params=[req.assignment.church_id];let where='church_id=$1'
  if(req.query.periodId){params.push(req.query.periodId);where+=` AND to_char(date,$$YYYY-MM$$)=$${params.length}`}
  if(req.query.kind){params.push(req.query.kind);where+=` AND kind=$${params.length}`}
  if(req.query.category){params.push(req.query.category);where+=` AND category=$${params.length}`}
  if(req.query.from){params.push(req.query.from);where+=` AND date>= $${params.length}`}
  if(req.query.to){params.push(req.query.to);where+=` AND date<= $${params.length}`}
  const result=await pool.query(`SELECT * FROM treasury_entries WHERE ${where} ORDER BY date DESC`,params)
  res.json({data:result.rows.map(row=>({...row,amount:minorToDecimal(row.amount_minor),currency:row.currency}))})
}))

treasuryRouter.post('/treasury/entries',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-treasurer') throw new ApiError(403,'FORBIDDEN','Only a local treasurer can create treasury entries.')
  const body=z.object({churchId:z.string(),kind:z.enum(['Receipt','Expense']),category:z.string().min(1),amount:z.union([z.string(),z.number()]),currency:z.literal('GHS').default('GHS'),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),reference:z.string().optional(),giver:z.string().optional(),note:z.string().optional(),periodId:z.string().optional()}).parse(req.body)
  if(body.churchId!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
  const period=body.periodId||body.date.slice(0,7)
  if(!body.date.startsWith(period)) throw new ApiError(422,'VALIDATION_ERROR','Entry date is outside the selected period.')
  if(body.kind==='Receipt'&&!body.giver?.trim()) throw new ApiError(422,'VALIDATION_ERROR','A giver or anonymous label is required.')
  let minor
  try{minor=typeof body.amount==='number'?decimalToMinor(body.amount.toFixed(2)):decimalToMinor(body.amount)}catch(error){throw new ApiError(422,'VALIDATION_ERROR',error.message)}
  if(minor<=0) throw new ApiError(422,'VALIDATION_ERROR','Amount must be positive.')
  const result=await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const row=await client.query(`INSERT INTO treasury_entries (church_id,kind,category,amount_minor,currency,date,reference,giver,note) VALUES ($1,$2,$3,$4,'GHS',$5,$6,$7,$8) RETURNING *`,[body.churchId,body.kind,body.category,minor,body.date,body.reference||null,body.kind==='Receipt'?body.giver.trim():null,body.note||null])
    await completeIdempotent(client,req.auth.officerId,'treasury-entry',req.idempotencyKey,'treasury-entry',row.rows[0].id,201)
    return row.rows[0]
  })
  res.status(201).set('Location',`/api/v1/treasury/entries/${result.id}`).json({data:{...result,amount:minorToDecimal(minor)}})
}))

treasuryRouter.get('/treasury/documents',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-treasurer') throw new ApiError(403,'FORBIDDEN','Supporting documents are local-treasurer only.')
  const params=[req.assignment.church_id];let where='church_id=$1'
  if(req.query.periodId){params.push(req.query.periodId);where+=` AND period_id=$${params.length}`}
  if(req.query.category){params.push(req.query.category);where+=` AND category=$${params.length}`}
  if(req.query.status){params.push(req.query.status);where+=` AND status=$${params.length}`}
  const result=await pool.query(`SELECT * FROM treasury_documents WHERE ${where} ORDER BY date DESC`,params)
  res.json({data:result.rows.map(row=>({...row,amount:minorToDecimal(row.amount_minor)}))})
}))

treasuryRouter.get('/treasury/figures',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-treasurer') throw new ApiError(403,'FORBIDDEN','Treasury figures are local-treasurer only.')
  const churchId=req.query.churchId||req.assignment.church_id
  if(churchId!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
  const periodId=req.query.periodId||req.query.periodId
  if(!periodId) throw new ApiError(400,'VALIDATION_ERROR','periodId is required.')
  const figures=await liveFigures(churchId,periodId)
  res.json({data:figures,meta:{source:'live',churchId,periodId}})
}))

treasuryRouter.get('/treasury/reports',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  if(!['local-treasurer','district-treasury','district-pastor'].includes(role)) throw new ApiError(403,'FORBIDDEN','No treasury report scope.')
  const {page,pageSize,offset}=pagination(req);const params=[];const filters=[]
  if(pastorDistrict(req)){params.push(pastorDistrict(req));filters.push(`church_id IN (SELECT id FROM congregations WHERE district_id=$${params.length})`)}
  if(role==='local-treasurer'){params.push(req.assignment.church_id);filters.push(`church_id=$${params.length}`)}
  if(role==='district-treasury'||role==='district-pastor'){filters.push(`status<> 'Draft'`)}
  if(req.query.churchId){params.push(req.query.churchId);filters.push(`church_id=$${params.length}`)}
  if(req.query.periodId){params.push(req.query.periodId);filters.push(`period_id=$${params.length}`)}
  if(req.query.status){params.push(req.query.status);filters.push(`status=$${params.length}`)}
  const where=filters.length?`WHERE ${filters.join(' AND ')}`:''
  const count=await pool.query(`SELECT count(*) FROM treasury_reports ${where}`,params)
  const result=await pool.query(`SELECT * FROM treasury_reports ${where} ORDER BY period_id DESC,church_id LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,pageSize,offset])
  const data=result.rows.map(row=>({...row,figures:row.submitted_snapshot?.figures||row.figures,summary:row.submitted_snapshot?.summary||row.summary}))
  res.json({data,meta:listMeta(req,Number(count.rows[0].count),{periodId:req.query.periodId||null})})
}))

treasuryRouter.post('/treasury/reports',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-treasurer') throw new ApiError(403,'FORBIDDEN','Only a local treasurer can create a treasury report.')
  const body=z.object({churchId:z.string(),periodId:z.string(),summary:z.string().min(1)}).parse(req.body)
  if(body.churchId!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Congregation is outside the active assignment.')
  const existing=await pool.query('SELECT id FROM treasury_reports WHERE church_id=$1 AND period_id=$2',[body.churchId,body.periodId])
  if(existing.rowCount) throw new ApiError(409,'CONFLICT','A treasury report already exists for this congregation and period.')
  const figures=await liveFigures(body.churchId,body.periodId)
  const id=`treasury-${body.churchId}-${body.periodId}`
  const result=await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const row=await client.query(`INSERT INTO treasury_reports (id,church_id,period_id,status,figures,summary) VALUES ($1,$2,$3,'Draft',$4::jsonb,$5) RETURNING *`,[id,body.churchId,body.periodId,JSON.stringify(figures),body.summary])
    await client.query(`INSERT INTO treasury_report_history (report_id,action,actor_id,note) VALUES ($1,'Draft prepared',$2,'')`,[id,req.auth.officerId])
    await completeIdempotent(client,req.auth.officerId,'treasury-report-create',req.idempotencyKey,'treasury-report',id,201)
    return row.rows[0]
  })
  setRevision(res,result.revision)
  res.status(201).set('Location',`/api/v1/treasury/reports/${result.id}`).json({data:result})
}))

treasuryRouter.get('/treasury/reports/:reportId',asyncHandler(async(req,res)=>{
  const role=req.assignment?.role
  const result=await pool.query('SELECT * FROM treasury_reports WHERE id=$1',[req.params.reportId])
  if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Treasury report not found.')
  const row=result.rows[0]
  if(role==='local-treasurer'&&row.church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
  if(!['local-treasurer','district-treasury','district-pastor'].includes(role)) throw new ApiError(403,'FORBIDDEN','No treasury report scope.')
  if(role!=='local-treasurer'){
    if(row.status==='Draft') throw new ApiError(404,'NOT_FOUND','Report has not been submitted.')
    row.figures=row.submitted_snapshot?.figures||row.figures;row.summary=row.submitted_snapshot?.summary||row.summary
  }
  setRevision(res,row.revision)
  res.json({data:row})
}))

treasuryRouter.patch('/treasury/reports/:reportId',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-treasurer') throw new ApiError(403,'FORBIDDEN','Only a local treasurer can edit this report.')
  const body=z.object({summary:z.string().min(1),responseNote:z.string().optional()}).parse(req.body)
  const current=await pool.query('SELECT * FROM treasury_reports WHERE id=$1',[req.params.reportId])
  if(!current.rowCount) throw new ApiError(404,'NOT_FOUND','Treasury report not found.')
  if(current.rows[0].church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
  if(!['Draft','Correction requested'].includes(current.rows[0].status)) throw new ApiError(409,'CONFLICT','Only drafts and correction-requested reports can be edited.')
  if (!req.get('If-Match')) throw new ApiError(412,'STALE_REVISION','If-Match revision is required.')
  requireIfMatch(req,current.rows[0].revision)
  const figures=await liveFigures(current.rows[0].church_id,current.rows[0].period_id)
  const result=await pool.query(`UPDATE treasury_reports SET summary=$1,response_note=$2,figures=$3::jsonb,revision=revision+1,updated_at=NOW() WHERE id=$4 RETURNING *`,[body.summary,body.responseNote||null,JSON.stringify(figures),req.params.reportId])
  await pool.query(`INSERT INTO treasury_report_history (report_id,action,actor_id,note) VALUES ($1,'Draft saved',$2,'')`,[req.params.reportId,req.auth.officerId])
  setRevision(res,result.rows[0].revision)
  res.json({data:result.rows[0]})
}))

treasuryRouter.post('/treasury/reports/:reportId/submit',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='local-treasurer') throw new ApiError(403,'FORBIDDEN','Only a local treasurer can submit.')
  const body=z.object({responseNote:z.string().optional()}).parse(req.body||{})
  await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const result=await client.query('SELECT * FROM treasury_reports WHERE id=$1 FOR UPDATE',[req.params.reportId])
    if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Treasury report not found.')
    const row=result.rows[0];if(row.church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
    if(!['Draft','Correction requested'].includes(row.status)) throw new ApiError(409,'CONFLICT','Only drafts and correction-requested reports can be submitted.')
    if(!row.summary?.trim()) throw new ApiError(422,'VALIDATION_ERROR','Summary is required.')
    if(row.status==='Correction requested'&&!body.responseNote?.trim()) throw new ApiError(422,'VALIDATION_ERROR','A correction response is required.')
    const figures=await liveFigures(row.church_id,row.period_id)
    const status=row.status==='Correction requested'?'Resubmitted':'Submitted'
    const snapshot={figures,summary:row.summary,responseNote:body.responseNote||row.response_note||''}
    await client.query(`UPDATE treasury_reports SET status=$1,submitted_snapshot=$2::jsonb,figures=$3::jsonb,response_note=$4,submission_count=submission_count+1,revision=revision+1,updated_at=NOW() WHERE id=$5`,[status,JSON.stringify(snapshot),JSON.stringify(figures),body.responseNote||row.response_note||'',req.params.reportId])
    await client.query(`INSERT INTO treasury_report_history (report_id,action,actor_id,note,figures) VALUES ($1,$2,$3,$4,$5::jsonb)`,[req.params.reportId,status==='Resubmitted'?'Treasury report resubmitted':'Treasury report submitted',req.auth.officerId,body.responseNote||'',JSON.stringify(figures)])
    await notifyReport(client,req,{kind:'treasury',report:row,submitted:true,status})
    await completeIdempotent(client,req.auth.officerId,'treasury-report-submit',req.idempotencyKey,'treasury-report',req.params.reportId,200)
  })
  const updated=await pool.query('SELECT * FROM treasury_reports WHERE id=$1',[req.params.reportId])
  res.json({data:updated.rows[0]})
}))

treasuryRouter.post('/treasury/reports/:reportId/review',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-treasury') throw new ApiError(403,'FORBIDDEN','Only a District Treasury Officer can review.')
  const body=z.object({outcome:z.enum(['correction','received']),note:z.string().optional()}).parse(req.body)
  if(body.outcome==='correction'&&!body.note?.trim()) throw new ApiError(422,'VALIDATION_ERROR','A correction note is required.')
  await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const result=await client.query('SELECT * FROM treasury_reports WHERE id=$1 FOR UPDATE',[req.params.reportId])
    if(!result.rowCount) throw new ApiError(404,'NOT_FOUND','Treasury report not found.')
    const row=result.rows[0];if(!['Submitted','Resubmitted'].includes(row.status)) throw new ApiError(409,'CONFLICT','Only submitted or resubmitted reports can be reviewed.')
    const status=body.outcome==='correction'?'Correction requested':'Received'
    await client.query(`UPDATE treasury_reports SET status=$1,correction_note=$2,response_note='',revision=revision+1,updated_at=NOW() WHERE id=$3`,[status,body.outcome==='correction'?body.note.trim():row.correction_note||'',req.params.reportId])
    await client.query(`INSERT INTO treasury_report_history (report_id,action,actor_id,note) VALUES ($1,$2,$3,$4)`,[req.params.reportId,status==='Received'?'Report received':'Correction requested',req.auth.officerId,body.note||''])
    await notifyReport(client,req,{kind:'treasury',report:row,status})
    await completeIdempotent(client,req.auth.officerId,'treasury-report-review',req.idempotencyKey,'treasury-report',req.params.reportId,200)
  })
  const updated=await pool.query('SELECT * FROM treasury_reports WHERE id=$1',[req.params.reportId])
  res.json({data:updated.rows[0]})
}))

treasuryRouter.get('/treasury/reports/:reportId/history',asyncHandler(async(req,res)=>{
  const report=await pool.query('SELECT * FROM treasury_reports WHERE id=$1',[req.params.reportId])
  if(!report.rowCount) throw new ApiError(404,'NOT_FOUND','Treasury report not found.')
  const role=req.assignment?.role
  if(role==='local-treasurer'&&report.rows[0].church_id!==req.assignment.church_id) throw new ApiError(403,'FORBIDDEN','Report is outside the active congregation.')
  const result=await pool.query(`SELECT h.*,o.name actor_name FROM treasury_report_history h LEFT JOIN officers o ON o.id=h.actor_id WHERE h.report_id=$1 ORDER BY h.created_at`,[req.params.reportId])
  res.json({data:['district-treasury','district-pastor'].includes(role)?result.rows.filter(row=>row.action!=='Draft saved'):result.rows})
}))

treasuryRouter.get('/districts/:districtId/treasury-inbox',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-treasury') throw new ApiError(403,'FORBIDDEN','District Treasury scope required.')
  const {page,pageSize,offset}=pagination(req);const params=[req.params.districtId];let where=`church_id IN (SELECT id FROM congregations WHERE district_id=$1) AND status<> 'Draft'`
  if(req.query.churchId){params.push(req.query.churchId);where+=` AND church_id=$${params.length}`}
  if(req.query.periodId){params.push(req.query.periodId);where+=` AND period_id=$${params.length}`}
  if(req.query.status){params.push(req.query.status);where+=` AND status=$${params.length}`}
  const count=await pool.query(`SELECT count(*) FROM treasury_reports WHERE ${where}`,params)
  const result=await pool.query(`SELECT * FROM treasury_reports WHERE ${where} ORDER BY updated_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`,[...params,pageSize,offset])
  const data=result.rows.map(row=>({...row,figures:row.submitted_snapshot?.figures||row.figures,summary:row.submitted_snapshot?.summary||row.summary}))
  res.json({data,meta:listMeta(req,Number(count.rows[0].count),{districtId:req.params.districtId,periodId:req.query.periodId||null})})
}))

treasuryRouter.get('/districts/:districtId/treasury-summaries',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-treasury') throw new ApiError(403,'FORBIDDEN','District Treasury scope required.')
  const periodId=req.query.periodId
  if(!periodId) throw new ApiError(400,'VALIDATION_ERROR','periodId is required.')
  const churches=await pool.query("SELECT id,name FROM congregations WHERE district_id=$1 AND status='Active'",[req.params.districtId])
  const data=[]
  for(const church of churches.rows){
    const report=await pool.query("SELECT * FROM treasury_reports WHERE church_id=$1 AND period_id=$2 AND status<> 'Draft'",[church.id,periodId])
    data.push({churchId:church.id,churchName:church.name,status:report.rowCount?report.rows[0].status:'Not submitted',included:report.rowCount>0,figures:report.rowCount?(report.rows[0].submitted_snapshot?.figures||report.rows[0].figures):null})
  }
  res.json({data,meta:{districtId:req.params.districtId,periodId,source:'submittedSnapshot'}})
}))

treasuryRouter.get('/districts/:districtId/treasury-consolidation',asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='district-treasury') throw new ApiError(403,'FORBIDDEN','District Treasury scope required.')
  const periodId=req.query.periodId
  if(!periodId) throw new ApiError(400,'VALIDATION_ERROR','periodId is required.')
  const churches=await pool.query("SELECT id,name FROM congregations WHERE district_id=$1 AND status='Active'",[req.params.districtId])
  const totals={receipts:'0.00',expenses:'0.00',balance:'0.00',receiptCount:0,expenseCount:0,supportingDocuments:0}
  const rows=[]
  for(const church of churches.rows){
    const report=await pool.query("SELECT * FROM treasury_reports WHERE church_id=$1 AND period_id=$2 AND status<> 'Draft'",[church.id,periodId])
    if(report.rowCount){
      const figures=report.rows[0].submitted_snapshot?.figures||report.rows[0].figures
      const toMinor=value=>Number(String(value).split('.')[0])*100+Number(String(value).split('.')[1]||0)
      totals.receipts=minorToDecimal(toMinor(totals.receipts)+toMinor(figures.receipts))
      totals.expenses=minorToDecimal(toMinor(totals.expenses)+toMinor(figures.expenses))
      totals.balance=minorToDecimal(toMinor(totals.balance)+toMinor(figures.balance))
      totals.receiptCount+=Number(figures.receiptCount||0);totals.expenseCount+=Number(figures.expenseCount||0);totals.supportingDocuments+=Number(figures.supportingDocuments||0)
      rows.push({churchId:church.id,churchName:church.name,status:report.rows[0].status,included:true,figures})
    }else rows.push({churchId:church.id,churchName:church.name,status:'Not submitted',included:false,figures:null})
  }
  res.json({data:{totals,rows,coverage:`${rows.filter(row=>row.included).length}/${rows.length}`,source:'submittedSnapshot',period:{periodId},calculation:'sum all non-draft submitted treasury snapshots'}})
}))

treasuryRouter.get('/finance/entries',asyncHandler(async(req,res)=>{
  if(!['system-admin','district-pastor'].includes(req.assignment?.role)) throw new ApiError(403,'FORBIDDEN','Generic finance scope required.')
  const params=[];let where='TRUE'
  if(pastorDistrict(req)){params.push(pastorDistrict(req));where+=` AND church_id IN (SELECT id FROM congregations WHERE district_id=$${params.length})`}
  if(req.query.churchId){params.push(req.query.churchId);where+=` AND church_id=$${params.length}`}
  if(req.query.kind){params.push(req.query.kind);where+=` AND kind=$${params.length}`}
  if(req.query.periodId){params.push(req.query.periodId);where+=` AND to_char(date,$$YYYY-MM$$)=$${params.length}`}
  if(req.query.search){params.push(`%${req.query.search}%`);where+=` AND category ILIKE $${params.length}`}
  const result=await pool.query(`SELECT * FROM finance_entries WHERE ${where} ORDER BY date DESC`,params)
  res.json({data:result.rows.map(row=>({...row,amount:minorToDecimal(row.amount_minor)}))})
}))

treasuryRouter.post('/finance/entries',requireIdempotency,asyncHandler(async(req,res)=>{
  if(req.assignment?.role!=='system-admin') throw new ApiError(403,'FORBIDDEN','Only System Administrator can add generic finance entries.')
  const body=z.object({churchId:z.string(),kind:z.enum(['Income','Expense']),category:z.string().min(1),amount:z.union([z.string(),z.number()]),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),note:z.string().optional()}).parse(req.body)
  let minor
  try{minor=typeof body.amount==='number'?decimalToMinor(body.amount.toFixed(2)):decimalToMinor(body.amount)}catch(error){throw new ApiError(422,'VALIDATION_ERROR',error.message)}
  if(minor<=0) throw new ApiError(422,'VALIDATION_ERROR','Amount must be positive.')
  const result=await withTransaction(async client=>{
    await guardIdempotency(client,req)
    const row=await client.query(`INSERT INTO finance_entries (church_id,kind,category,amount_minor,date,note) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,[body.churchId,body.kind,body.category,minor,body.date,body.note||null])
    await completeIdempotent(client,req.auth.officerId,'finance-entry',req.idempotencyKey,'finance-entry',row.rows[0].id,201)
    return row.rows[0]
  })
  res.status(201).set('Location',`/api/v1/finance/entries/${result.id}`).json({data:{...result,amount:minorToDecimal(minor)}})
}))

treasuryRouter.get('/finance/summary',asyncHandler(async(req,res)=>{
  if(!['system-admin','district-pastor'].includes(req.assignment?.role)) throw new ApiError(403,'FORBIDDEN','Generic finance scope required.')
  const params=[];let where='TRUE'
  if(pastorDistrict(req)){params.push(pastorDistrict(req));where+=` AND church_id IN (SELECT id FROM congregations WHERE district_id=$${params.length})`}
  if(req.query.churchId){params.push(req.query.churchId);where+=` AND church_id=$${params.length}`}
  if(req.query.periodId){params.push(req.query.periodId);where+=` AND to_char(date,$$YYYY-MM$$)=$${params.length}`}
  const result=await pool.query(`SELECT coalesce(sum(amount_minor) FILTER (WHERE kind='Income'),0) income,coalesce(sum(amount_minor) FILTER (WHERE kind='Expense'),0) expense FROM finance_entries WHERE ${where}`,params)
  const income=Number(result.rows[0].income),expense=Number(result.rows[0].expense)
  res.json({data:{income:minorToDecimal(income),expense:minorToDecimal(expense),balance:minorToDecimal(income-expense)}})
}))
