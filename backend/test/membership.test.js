import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeExtractedDate, normalizeExtractedFields } from '../src/membership/extraction-mapping.js'
import { parseMemberInput } from '../src/membership/validation.js'

test('membership extraction normalizes DD/MM/YYYY dates and repeated office history', () => {
  const date = normalizeExtractedDate('21/04/1990')
  assert.deepEqual(date, { value: '1990-04-21' })

  const normalized = normalizeExtractedFields({
    surname: 'Mensah',
    givenNames: 'Ama',
    dateOfBirth: '21/04/1990',
    dateLeftLocalChurch: '31/12/2025',
    churchOfficesHeld: [
      { office: 'Church Elder', place: 'Chiraa Central', dateFrom: '01/01/2023', dateTo: '31/12/2024' },
      { office: 'Church Clerk', place: 'Chiraa North', dateFrom: '15/01/2025', dateTo: '' },
    ],
  })
  assert.equal(normalized.information.dateOfBirth, '1990-04-21')
  assert.equal(normalized.information.churchOfficesHeld.length, 2)
  assert.equal(normalized.information.churchOfficesHeld[0].dateTo, '2024-12-31')
})

test('completed membership validation requires FF03 names and a congregation', () => {
  assert.throws(
    () => parseMemberInput({
      registrationState: 'Complete',
      surname: '',
      givenNames: '',
      churchId: 'church-1',
    }, { draft: false }),
    error => error.code === 'VALIDATION_ERROR',
  )
})
