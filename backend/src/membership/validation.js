import { z } from 'zod'
import { dateFields, selections, textFields } from './fields.js'
import { ApiError } from '../middleware/errors.js'

const nullableText = limit => z.string().trim().max(limit).nullable().optional().transform(value => value || null)
const date = z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}, 'Enter a valid calendar date.'), z.literal(''), z.null()]).optional().transform(value => value || null)
export const officeSchema = z.object({
  id: z.string().max(200).optional(), office: z.string().trim().max(300), place: nullableText(400),
  officeReference: nullableText(200), congregationId: nullableText(200), dateFrom: date, dateTo: date,
}).refine(value => !value.dateFrom || !value.dateTo || value.dateTo >= value.dateFrom, { path: ['dateTo'], message: 'End date must be on or after the start date.' })

const shape = {
  ...Object.fromEntries(textFields.map(key => [key, nullableText(key === 'membershipId' ? 100 : 1000)])),
  ...Object.fromEntries(dateFields.map(key => [key, date])),
  ...Object.fromEntries(Object.entries(selections).map(([key, options]) => [key, z.union([z.enum(options), z.literal(''), z.null()]).optional().transform(value => value || null)])),
  name: nullableText(500), churchId: z.string().min(1).max(200).optional(), departmentId: nullableText(200),
  email: z.string().trim().nullable().optional().refine(value=>!value || z.email().safeParse(value).success,'Enter a valid email address, such as name@example.com, or leave this field blank.').transform(value => value || null),
  status: z.enum(['Active','Inactive']).optional(), registrationState: z.enum(['Draft','Complete','Legacy']).optional(),
  notes: nullableText(100000), commentsObservations: nullableText(100000),
  churchOfficesHeld: z.array(officeSchema).optional(),
  emergencyContact: z.object({ name: nullableText(300), relationship: nullableText(200), phone: nullableText(100), nextOfKin: nullableText(300) }).optional(),
  allowDuplicate: z.boolean().optional(), duplicateReason: nullableText(1000),
}
// Partial input must not turn omitted optional fields into null during PATCH.
export function parseMemberInput(input, { current = null, draft = false } = {}) {
  const parsed = z.object(shape).parse(input)
  const value = Object.fromEntries(Object.entries(parsed).filter(([key]) => Object.hasOwn(input, key)))
  if (Object.hasOwn(value, 'commentsObservations')) value.notes = value.commentsObservations
  delete value.commentsObservations
  const next = { ...(current || {}), ...value }
  const registrationState = draft ? 'Draft' : value.registrationState || current?.registrationState || 'Complete'
  if (!current && registrationState === 'Legacy') throw new ApiError(422, 'VALIDATION_ERROR', 'New records must be completed registrations or drafts.')
  const errors = {}
  if (!next.churchId) errors.churchId = 'Choose a congregation.'
  if (registrationState === 'Complete') {
    if (!next.surname?.trim()) errors.surname = 'Surname is required for a completed registration.'
    if (!next.givenNames?.trim()) errors.givenNames = 'Given names are required for a completed registration.'
    next.churchOfficesHeld?.forEach((office,index) => {if(!office.office)errors[`churchOfficesHeld.${index}.office`]='Enter the office name or remove this row.'})
  }
  const today = new Date().toISOString().slice(0, 10)
  if (next.dateOfBirth && next.dateOfBirth > today) errors.dateOfBirth = 'Date of birth cannot be in the future.'
  if (next.dateOfBirth && next.dateOfBaptism && next.dateOfBaptism < next.dateOfBirth) errors.dateOfBaptism = 'Baptism cannot be before birth.'
  if (next.dateAcceptedInLocalChurch && next.dateLeftLocalChurch && next.dateLeftLocalChurch < next.dateAcceptedInLocalChurch) errors.dateLeftLocalChurch = 'Departure cannot be before local acceptance.'
  if (next.reasonForLeaving && !next.dateLeftLocalChurch) errors.dateLeftLocalChurch = 'Enter the departure date or clear the departure reason.'
  if (Object.keys(errors).length) throw new ApiError(422, 'VALIDATION_ERROR', 'Review the highlighted membership fields.', errors)
  value.registrationState = registrationState
  return value
}
