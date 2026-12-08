import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({ configFile: false, server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true } })
const originalWindow = globalThis.window
try {
  const data = await server.ssrLoadModule('/src/dashboard/demo/demoData.js')
  const admin = await server.ssrLoadModule('/src/dashboard/demo/adminModel.js')
  const store = await server.ssrLoadModule('/src/dashboard/demo/demoStore.js')
  let state = structuredClone(data.initialDemoState)
  const action = value => { const before = state.audit.length; state = store.reduceDemo(state, value); if (admin.adminActions.includes(value.type)) assert.equal(state.audit.length, before + 1, value.type); return state }
  const dual = state.assignments.filter(row => row.officerId === admin.DUAL_ROLE_OFFICER_ID && row.status === 'Active')
  assert.equal(dual.length, 2)
  assert.ok(dual.some(row => row.role === 'local-church-clerk' && row.churchId === 'cedar'))
  assert.ok(dual.some(row => row.role === 'district-department-leader' && row.departmentId === 'ay' && row.churchId === null))
  const congregation = { name: 'Sample Meadow SDA', code: 'DEMO-004', location: 'Fictional Meadow', address: 'Demo community D', email: 'meadow@example.com', meetingTimes: 'Sabbath 9 AM', status: 'Active', notes: 'Fictional test record' }
  action({ type: 'congregation.save', value: congregation, id: 'meadow' })
  assert.equal(state.congregations.at(-1).name, congregation.name)
  assert.equal(state.audit[0].action, 'Congregation added')
  assert.equal(state.audit[0].entityId, 'meadow')
  action({ type: 'congregation.save', value: { ...state.congregations.at(-1), name: 'Sample Meadow Hope SDA' } })
  assert.equal(data.churchName('meadow', state), 'Sample Meadow Hope SDA')
  assert.ok(state.audit[0].changes.some(change => change.field === 'name' && change.before === congregation.name && change.after === 'Sample Meadow Hope SDA'))
  assert.throws(() => action({ type: 'congregation.save', value: congregation }), /already uses/)
  const officer = { name: 'Sample Kofi Test', email: 'kofi.test@example.com', congregationId: 'meadow', status: 'Active', notes: 'Fictional officer' }
  action({ type: 'officer.save', value: officer, id: 'kofi' })
  assert.equal(state.audit[0].action, 'Sample account added')
  const assign = { officerId: 'kofi', role: 'local-church-clerk', districtId: admin.SAMPLE_DISTRICT_ID, churchId: 'meadow', departmentId: 'music' }
  action({ type: 'assignment.assign', value: assign, id: 'kofi-local' })
  assert.equal(state.assignments.at(-1).departmentId, null, 'Clerical roles must not retain hidden department scopes')
  action({ type: 'assignment.assign', value: { ...assign, role: 'district-department-leader', departmentId: 'ay' }, id: 'kofi-ay' })
  assert.equal(state.assignments.at(-1).churchId, null, 'District department roles must not retain a congregation scope')
  assert.equal(state.assignments.filter(row => row.officerId === 'kofi' && row.status === 'Active').length, 2)
  assert.equal(state.audit[0].action, 'Role assigned')
  const count = state.audit.length
  assert.throws(() => action({ type: 'assignment.assign', value: assign }), /already has/)
  assert.throws(() => action({ type: 'assignment.assign', value: { ...assign, churchId: '' } }), /congregation/)
  assert.throws(() => action({ type: 'assignment.assign', value: { ...assign, role: 'local-department-leader', departmentId: '' } }), /department/)
  assert.equal(state.audit.length, count, 'Failed changes must not append audit entries')
  action({ type: 'assignment.assign', value: { ...assign, role: 'district-clerk' }, id: 'kofi-district' })
  assert.equal(state.assignments.at(-1).churchId, null)
  assert.equal(state.assignments.at(-1).districtId, admin.SAMPLE_DISTRICT_ID)
  action({ type: 'assignment.assign', value: { ...assign, role: 'system-admin' }, id: 'kofi-system' })
  assert.equal(state.assignments.at(-1).districtId, null)
  action({ type: 'assignment.assign', value: { ...assign, role: 'local-department-leader', departmentId: 'sabbath-school' }, id: 'kofi-local-school' })
  assert.equal(state.assignments.at(-1).churchId, 'meadow')
  assert.equal(state.assignments.at(-1).departmentId, 'sabbath-school')
  const preview = { ...state.session, role: 'district-department-leader', departmentId: 'ay', assignmentId: 'kofi-ay' }
  assert.equal(data.activeAssignment(preview, state).officer.id, 'kofi')
  assert.equal(data.activeAssignment(preview, state).scope, 'District AY')
  assert.throws(() => action({ type: 'assignment.revoke', assignmentId: 'kofi-ay', reason: '' }), /reason/)
  action({ type: 'assignment.revoke', assignmentId: 'kofi-ay', reason: 'Sample term completed.' })
  assert.equal(state.assignments.find(row => row.id === 'kofi-ay').status, 'Revoked')
  assert.equal(state.assignments.find(row => row.id === 'kofi-local').status, 'Active')
  assert.ok(state.audit[0].summary.includes('Sample term completed.'))
  assert.throws(() => action({ type: 'assignment.revoke', assignmentId: 'kofi-ay', reason: 'Again' }), /active assignment/)
  action({ type: 'officer.save', value: { ...state.officers.find(row => row.id === 'kofi'), status: 'Suspended' } })
  assert.throws(() => action({ type: 'assignment.assign', value: { ...assign, role: 'local-treasurer' } }), /active sample officer/)
  action({ type: 'settings.save', value: { districtLabel: 'Fictional Demo District', supportEmail: 'support@example.com', showReminders: false } })
  assert.equal(state.audit[0].action, 'Demo settings edited')
  assert.ok(!data.notificationsFor(state).some(row => row.id === 'demo-period'))
  assert.equal(data.activeAssignment({ ...state.session, role: 'district-clerk' }, state).scope, 'Fictional Demo District · all sample congregations')
  state = store.reduceDemo(state, { type: 'session', value: { role: 'local-church-clerk', churchId: 'meadow' } })
  assert.throws(() => action({ type: 'congregation.save', value: congregation }), /System Administrator/)
  const hydrated = store.hydrateDemoState(JSON.parse(JSON.stringify(state)))
  assert.equal(hydrated.session.churchId, 'meadow')
  assert.ok(hydrated.audit.some(row => row.action === 'Role revoked'))
  assert.ok(hydrated.officers.some(row => row.id === 'kofi'))
  const old = { ...state, version: 2 }
  for (const key of ['congregations', 'departments', 'officers', 'assignments', 'audit', 'settings']) delete old[key]
  old.session = { ...old.session, churchId: 'cedar' }
  assert.equal(store.hydrateDemoState(old).version, data.initialDemoState.version)
  assert.ok(store.hydrateDemoState(old).assignments.some(row => row.officerId === admin.DUAL_ROLE_OFFICER_ID))
  const records = new Map([['chiraa.website-content.v1', 'wcm-untouched']])
  const browser = new EventTarget()
  browser.localStorage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  globalThis.window = browser
  store.dispatchDemo({ type: 'congregation.save', value: congregation, id: 'persisted-congregation' })
  const persisted = JSON.parse(records.get(store.DEMO_STORAGE_KEY))
  assert.equal(persisted.audit[0].entityId, 'persisted-congregation')
  assert.ok(persisted.congregations.some(row => row.id === 'persisted-congregation'))
  assert.equal(records.get('chiraa.website-content.v1'), 'wcm-untouched')
  const beforeFailure = structuredClone(store.getDemoState())
  browser.localStorage.setItem = () => { throw new Error('Storage unavailable') }
  assert.throws(() => store.dispatchDemo({ type: 'settings.save', value: { ...beforeFailure.settings, districtLabel: 'Unsaved' } }), /Storage unavailable/)
  assert.deepEqual(store.getDemoState(), beforeFailure, 'Directory data and audit entries must persist atomically')
  console.log('Administrator checks passed: multi-role fixture, all scope types, congregation/account edits, independent revocation, audit entries, settings, migrations and atomic persistence.')
} finally {
  globalThis.window = originalWindow
  await server.close()
}
