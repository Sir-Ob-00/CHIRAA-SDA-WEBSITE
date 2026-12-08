import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true } })
try {
  const data = await server.ssrLoadModule('/src/dashboard/demo/demoData.js')
  const model = await server.ssrLoadModule('/src/dashboard/demo/treasuryModel.js')
  const store = await server.ssrLoadModule('/src/dashboard/demo/demoStore.js')
  const navigation = await server.ssrLoadModule('/src/dashboard/demo/navigation.js')
  let state = structuredClone(data.initialDemoState)
  const action = value => { state = store.reduceDemo(state, value); return state }
  const role = (value, periodId = '2026-12') => action({ type: 'session', value: { role: value, churchId: 'cedar', periodId } })
  const current = () => state.treasuryReports.find(report => report.id === 'treasury-cedar-2026-12')

  role('local-treasurer')
  assert.deepEqual(navigation.navigationFor(state.session.role).find(group => group.label === 'Local Church Operations').items.map(row => row.label), ['Overview', 'Receipts and Giving', 'Expenses', 'Supporting Documents', 'Treasury Reports'])
  const localFigures = model.treasuryFigures(state, 'cedar', '2026-12')
  assert.deepEqual(localFigures, { receipts: 1095, expenses: 275, balance: 820, receiptCount: 3, expenseCount: 2, supportingDocuments: 2 })
  assert.equal(model.treasuryFigures(state, 'cedar', '2026-11').receipts, 500)
  assert.ok(state.treasuryEntries.filter(row => row.kind === 'Receipt').every(row => row.giver))
  assert.equal(model.consolidatedTreasuryReport(state, '2026-12').included.length, 2, 'Draft reports are excluded from district totals')

  action({ type: 'treasury.report.save', id: current().id, value: { ...current(), summary: 'Cedar Grove fictional December treasury summary.' }, submit: true })
  assert.equal(current().status, 'Submitted')
  assert.deepEqual(current().figures, localFigures)
  role('district-treasury')
  assert.deepEqual(navigation.navigationFor(state.session.role).find(group => group.label === 'District Operations').items.map(row => row.label), ['Overview', 'Congregation Summaries', 'Report Inbox', 'Consolidated Reports'])
  assert.equal(data.canDemoVisit(state.session.role, 'treasury-receipts'), false)
  assert.equal(data.canDemoVisit(state.session.role, 'treasury-inbox'), true)
  assert.equal(current().figures.receipts, 1095)
  assert.throws(() => action({ type: 'treasury.report.review', reportId: current().id, outcome: 'correction', note: '' }), /correction needed/)
  action({ type: 'treasury.report.review', reportId: current().id, outcome: 'correction', note: 'Please clarify the sample offering breakdown.' })
  assert.equal(current().status, 'Correction requested')

  role('local-treasurer')
  assert.equal(current().correctionNote, 'Please clarify the sample offering breakdown.')
  assert.throws(() => action({ type: 'treasury.report.save', value: { ...current(), summary: 'Updated sample summary', responseNote: '' }, submit: true }), /Explain the correction/)
  action({ type: 'treasury.report.save', value: { ...current(), summary: 'Updated sample summary', responseNote: 'The total combines the listed sample receipts.' } })
  assert.equal(model.treasuryReportView(current()).figures.receipts, 1095, 'District view retains the last submitted snapshot during local drafts')
  action({ type: 'treasury.report.save', value: { ...current(), summary: 'Updated sample summary', responseNote: 'The total combines the listed sample receipts.' }, submit: true })
  assert.equal(current().status, 'Resubmitted')
  assert.equal(current().submissionCount, 2)

  role('district-treasury')
  const consolidated = model.consolidatedTreasuryReport(state, '2026-12')
  assert.equal(consolidated.included.length, 3)
  assert.deepEqual(consolidated.totals, {
    receipts: 2595, expenses: 605, balance: 1990,
    receiptCount: 5, expenseCount: 4, supportingDocuments: 5,
  })
  assert.equal(consolidated.included.find(row => row.church.id === 'cedar').report.figures.receipts, localFigures.receipts)
  action({ type: 'treasury.report.review', reportId: current().id, outcome: 'received', note: 'Sample treasury report received.' })
  assert.equal(current().status, 'Received')

  role('local-treasurer')
  assert.throws(() => action({ type: 'treasury.entry.save', value: { churchId: 'river', kind: 'Receipt', category: 'Sample offering', amount: 10, date: '2026-12-05', giver: 'Sample Donor' } }), /outside/)
  assert.throws(() => action({ type: 'treasury.entry.save', value: { churchId: 'cedar', kind: 'Expense', category: 'Sample supplies', amount: 10, date: '2026-11-05' } }), /within the selected reporting period/)
  const old = { ...structuredClone(data.initialDemoState), version: 4 }
  delete old.treasuryEntries
  delete old.treasuryDocuments
  delete old.treasuryReports
  const migrated = store.hydrateDemoState(old)
  assert.equal(migrated.version, data.initialDemoState.version)
  assert.ok(migrated.treasuryReports.length)
  console.log('Treasury checks passed: role navigation, period calculations, local-only giving detail, shared submission/review/resubmission, consolidated totals, validation and v4 migration.')
} finally {
  await server.close()
}
