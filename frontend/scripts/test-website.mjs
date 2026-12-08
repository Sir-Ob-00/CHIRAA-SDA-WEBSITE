import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({ configFile: false, server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true } })
try {
  const { initialDemoState, demoRoles } = await server.ssrLoadModule('/src/dashboard/demo/demoData.js')
  const { reduceDemo, hydrateDemoState } = await server.ssrLoadModule('/src/dashboard/demo/demoStore.js')
  const { contentAccess } = await server.ssrLoadModule('/src/dashboard/demo/contentAssignments.js')
  const { navigationFor } = await server.ssrLoadModule('/src/dashboard/demo/navigation.js')
  let state = structuredClone(initialDemoState)
  const role = (role, churchId = 'cedar', departmentId = 'ay') => { state = reduceDemo(state, { type: 'session', value: { role, churchId, departmentId } }) }
  assert.equal(demoRoles.length, 8)
  const originalAssignments = state.assignments.length
  role('local-church-clerk')
  assert.equal(contentAccess(state).permission, 'local-contributor')
  assert.equal(contentAccess(state).editable, false)
  assert.ok(navigationFor(state.session.role, state).find(group => group.label === 'Website').items.some(item => item.label === 'Site Pages'))
  role('local-church-clerk', 'river')
  assert.equal(contentAccess(state), null, 'Another officer with the same role has no content grant')
  role('district-department-leader')
  assert.equal(contentAccess(state).permission, 'local-contributor', 'Content grant follows Ama across her two officer assignments')
  role('district-clerk')
  assert.equal(contentAccess(state).editable, true)
  const persisted = hydrateDemoState(JSON.parse(JSON.stringify(state)))
  assert.equal(contentAccess(persisted).permission, 'district-editor')
  const revoked = structuredClone(state)
  revoked.contentAssignments.find(row => row.permission === 'district-editor').status = 'Revoked'
  assert.equal(contentAccess(revoked), null)
  const suspended = structuredClone(state)
  suspended.officers.find(row => row.id === 'district-clerk:district:all').status = 'Suspended'
  assert.equal(contentAccess(suspended), null)
  role('local-treasurer')
  assert.equal(contentAccess(state), null)
  role('system-admin')
  assert.equal(contentAccess(state).editable, true)
  const old = structuredClone(state); old.version = 6; delete old.contentAssignments
  old.reports[0].summary = 'Preserved operational change'
  const migrated = hydrateDemoState(old)
  assert.equal(migrated.contentAssignments.length, 2)
  assert.equal(migrated.reports[0].summary, 'Preserved operational change')
  assert.equal(migrated.assignments.length, originalAssignments)
  assert.equal(demoRoles.length, 8)
  console.log('Website assignment checks passed: officer-level grants, eight roles, read-only contributor, designated editor, revoked/suspended access, persistence and v6 migration.')
} finally { await server.close() }
