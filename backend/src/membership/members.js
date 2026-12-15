import { randomUUID } from 'node:crypto'
import { ApiError } from '../middleware/errors.js'
import { requireIfMatch } from '../utils/etag.js'
import { completeIdempotent, guardIdempotency } from '../middleware/idempotency.js'
import { assertMembershipScope, membershipAudit, validateCongregation } from './access.js'
import { parseMemberInput } from './validation.js'
import { findDuplicates } from './duplicates.js'
import { dateFields, snake, toCamel } from './fields.js'

export async function getMember(client, req, id, { lock = false } = {}) {
  const found = await client.query(`SELECT * FROM members WHERE id=$1${lock ? ' FOR UPDATE' : ''}`, [id])
  if (!found.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Member not found.')
  assertMembershipScope(req, found.rows[0].church_id)
  return found.rows[0]
}

export async function hydrateMember(client, row) {
  const result = toCamel(row)
  for(const field of dateFields)if(result[field])result[field]=String(result[field]).slice(0,10)
  const offices = await client.query('SELECT * FROM member_office_history WHERE member_id=$1 AND removed_at IS NULL ORDER BY position,created_at', [row.id])
  const documents = await client.query('SELECT id,original_filename,mime_type,file_size,uploaded_at,document_type FROM membership_documents WHERE member_id=$1 AND deleted_at IS NULL ORDER BY uploaded_at DESC', [row.id])
  const history = await client.query('SELECT id,event_type,previous_status,new_status,reason,created_at FROM membership_history WHERE member_id=$1 ORDER BY created_at DESC', [row.id])
  const historyOffices=toCamel(offices.rows).map(office=>({...office,dateFrom:office.dateFrom?.slice(0,10) || null,dateTo:office.dateTo?.slice(0,10) || null}))
  return { ...result, commentsObservations: result.notes, churchOfficesHeld: historyOffices, documents: toCamel(documents.rows), membershipHistory: toCamel(history.rows) }
}

async function replaceOffices(client, req, memberId, offices) {
  const existing = await client.query('SELECT id FROM member_office_history WHERE member_id=$1', [memberId])
  const ids = new Set(existing.rows.map(row => row.id))
  const submittedIds = new Set()
  for (const office of offices) {
    if (office.id && (!ids.has(office.id) || submittedIds.has(office.id))) throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid or repeated office history reference.')
    if (office.id) submittedIds.add(office.id)
    if (office.congregationId) {
      const congregation = await client.query('SELECT id FROM congregations WHERE id=$1', [office.congregationId])
      if (!congregation.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Office history contains an unknown congregation.')
    }
  }
  await client.query('UPDATE member_office_history SET removed_at=NOW(),updated_at=NOW() WHERE member_id=$1 AND removed_at IS NULL', [memberId])
  for (const [position, office] of offices.entries()) {
    if (office.id) {
      await client.query('UPDATE member_office_history SET office=$1,place=$2,office_reference=$3,congregation_id=$4,date_from=$5,date_to=$6,position=$7,removed_at=NULL,updated_at=NOW() WHERE id=$8 AND member_id=$9', [office.office,office.place,office.officeReference,office.congregationId,office.dateFrom,office.dateTo,position,office.id,memberId])
    } else {
      await client.query('INSERT INTO member_office_history (member_id,office,place,office_reference,congregation_id,date_from,date_to,position,created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [memberId,office.office,office.place,office.officeReference,office.congregationId,office.dateFrom,office.dateTo,position,req.auth.officerId])
    }
  }
}

export async function saveMember(client, req, input, { id = null, draft = false, fromImport = false } = {}) {
  if (!fromImport) await guardIdempotency(client, req)
  const currentRow = id ? await getMember(client, req, id, { lock: true }) : null
  if (currentRow) requireIfMatch(req, currentRow.revision)
  const current = toCamel(currentRow)
  if(current)for(const field of dateFields)if(current[field])current[field]=String(current[field]).slice(0,10)
  const value = parseMemberInput(input, { current, draft })
  const next = { ...current, ...value }
  await validateCongregation(client, req, next.churchId)
  if (next.departmentId) {
    const department = await client.query('SELECT id FROM departments WHERE id=$1', [next.departmentId])
    if (!department.rowCount) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose a valid department.')
  }
  if (!draft && value.registrationState !== 'Draft' && !value.allowDuplicate) {
    const candidates = await findDuplicates(client, req, next, id)
    if (candidates.length) throw new ApiError(409, 'POTENTIAL_DUPLICATE', 'Possible matching members were found. Review them before continuing.', { candidates })
  }
  const memberId = id || randomUUID()
  if (Object.hasOwn(value, 'surname') || Object.hasOwn(value, 'givenNames') || !current) value.name = [next.givenNames, next.surname].filter(Boolean).join(' ') || next.name || ''
  if (!current) {
    value.membershipId ||= `FF03-${new Date().getUTCFullYear()}-${memberId.slice(0, 8).toUpperCase()}`
    value.status ||= 'Active'
  }
  const { churchOfficesHeld, allowDuplicate, duplicateReason, ...persisted } = value
  const entries = Object.entries(persisted).filter(([key]) => !['commentsObservations'].includes(key))
  const params = entries.map(([key, data]) => key === 'emergencyContact' ? JSON.stringify(data) : data)
  let result
  if (current) {
    const assignments = entries.map(([key], index) => `${snake(key)}=$${index + 1}${key === 'emergencyContact' ? '::jsonb' : ''}`)
    result = await client.query(`UPDATE members SET ${assignments.join(',')},updated_by=$${params.length + 1},updated_at=NOW(),revision=revision+1 WHERE id=$${params.length + 2} RETURNING *`, [...params, req.auth.officerId, memberId])
  } else {
    result = await client.query(`INSERT INTO members (id,${entries.map(([key]) => snake(key)).join(',')},created_by,updated_by) VALUES ($1,${entries.map(([key], index) => `$${index + 2}${key === 'emergencyContact' ? '::jsonb' : ''}`).join(',')},$${params.length + 2},$${params.length + 3}) RETURNING *`, [memberId,...params,req.auth.officerId,req.auth.officerId])
  }
  const row = result.rows[0]
  if (churchOfficesHeld !== undefined) {
    await replaceOffices(client, req, memberId, churchOfficesHeld)
    await membershipAudit(client, req, 'Office history updated', 'Member', memberId, row.church_id, { count: churchOfficesHeld.length })
  }
  await client.query('INSERT INTO membership_history (member_id,church_id,event_type,previous_status,new_status,reason,recorded_by) VALUES ($1,$2,$3,$4,$5,$6,$7)', [memberId,row.church_id,current ? (current.status !== row.status ? 'Status changed' : 'Record updated') : 'Record created',current?.status || null,row.status,duplicateReason || null,req.auth.officerId])
  await membershipAudit(client, req, current ? 'Member updated' : 'Member created', 'Member', memberId, row.church_id, { registrationState: row.registration_state, fieldsChanged: entries.map(([key]) => key), duplicateAcknowledged: allowDuplicate === true })
  if (current && current.status !== row.status) await membershipAudit(client, req, 'Membership status changed', 'Member', memberId, row.church_id, { previousStatus: current.status, newStatus: row.status })
  if (!fromImport && req.idempotencyKey) await completeIdempotent(client,req.auth.officerId,'membership-save',req.idempotencyKey,'Member',memberId,current ? 200 : 201)
  return hydrateMember(client, row)
}
