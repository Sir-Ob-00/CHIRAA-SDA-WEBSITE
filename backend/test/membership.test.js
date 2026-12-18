import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeExtractedDate, normalizeExtractedFields } from '../src/membership/extraction-mapping.js'
import { parseMemberInput } from '../src/membership/validation.js'
import { requireMembership, assertMembershipScope } from '../src/membership/access.js'
import { validateDocument } from '../src/membership/storage.js'
import { formMember, memberPayload, memberEmailError, memberFieldLabel } from '../../frontend/src/dashboard/membership/memberModel.js'

test('legacy member edit payload tolerates absent office history and reports invalid email',()=>{
  for(const churchOfficesHeld of [undefined,null,{},[]]) {
    const record={id:'m1',name:'Synthetic legacy member',churchId:'church-1',registrationState:'Legacy',churchOfficesHeld}
    const form=formMember(record)
    assert.equal(form.churchOfficesHeld.length,0)
    const payload=memberPayload(form,'Legacy')
    assert.doesNotThrow(()=>parseMemberInput(payload,{current:record}))
    assert.doesNotThrow(()=>memberPayload({...form,churchOfficesHeld:undefined},'Legacy'))
    payload.email='invalid.example'
    assert.throws(()=>parseMemberInput(payload,{current:record}),error=>error.issues?.some(issue=>issue.path.join('.')==='email' && issue.message===memberEmailError))
    payload.email='synthetic@example.test'
    assert.doesNotThrow(()=>parseMemberInput(payload,{current:record}))
  }
})

test('validation summary uses readable field names',()=>{
  assert.equal(memberFieldLabel('email'),'Email address')
  assert.equal(memberFieldLabel('churchOfficesHeld.1.dateTo'),'Office 2 — End date')
})

test('partial edits retain omitted fields and allow explicit clearing', () => {
  const current={churchId:'church-1',surname:'Synthetic',givenNames:'Test',registrationState:'Complete',phone:'123'}
  const value=parseMemberInput({phone:null},{current})
  assert.equal(value.phone,null)
  assert.equal(Object.hasOwn(value,'surname'),false)
})

test('drafts allow missing names but completed records reject impossible dates', () => {
  assert.equal(parseMemberInput({churchId:'church-1'},{draft:true}).registrationState,'Draft')
  for(const dateOfBirth of ['2025-02-30','2999-01-01'])assert.throws(()=>parseMemberInput({churchId:'church-1',surname:'Synthetic',givenNames:'Test',dateOfBirth}))
  assert.throws(()=>parseMemberInput({churchId:'church-1',surname:'Synthetic',givenNames:'Test',dateOfBirth:'2000-01-01',dateOfBaptism:'1990-01-01'}))
})

test('historical offices are unlimited and office dates remain ordered', () => {
  const input={churchId:'church-1',surname:'Synthetic',givenNames:'Test',churchOfficesHeld:Array.from({length:12},()=>({office:'Elder',place:'Synthetic church',dateFrom:'2020-01-01',dateTo:'2021-01-01'}))}
  assert.equal(parseMemberInput(input).churchOfficesHeld.length,12)
  input.churchOfficesHeld[0].dateTo='2019-01-01'
  assert.throws(()=>parseMemberInput(input))
})

test('membership access preserves existing role and congregation boundaries', () => {
  for(const role of ['pastor','district-clerk','local-church-elder'])assert.throws(()=>requireMembership({assignment:{role}},null,()=>{}),error=>error.status===403)
  let allowed=false
  requireMembership({assignment:{role:'system-admin'}},null,()=>{allowed=true})
  assert.equal(allowed,true)
  assert.throws(()=>assertMembershipScope({assignment:{role:'local-church-clerk',church_id:'a'}},'b'),error=>error.status===403)
})

test('document validation rejects unsupported content despite a PDF filename',async()=>{
  await assert.rejects(validateDocument(Buffer.from('<script>synthetic</script>'),'application/pdf'))
})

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
