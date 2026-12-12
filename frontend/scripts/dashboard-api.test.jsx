import assert from 'node:assert/strict';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import DashboardApp from '../src/dashboard/DashboardApp';
import { loadWorkspace, persist } from '../src/dashboard/workspace/WorkspaceContext';
import { navigationFor } from '../src/dashboard/demo/navigation';

async function main() {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost:5173', pretendToBeVisual: true });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Event: dom.window.Event, IS_REACT_ACT_ENVIRONMENT: true });
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.HTMLElement.prototype.scrollTo = () => {};
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  const { createRoot } = await import('react-dom/client');
  const roles = ['system-admin', 'district-pastor', 'district-clerk', 'local-church-clerk', 'district-treasury', 'local-treasurer', 'district-department-leader', 'local-department-leader'];
  let assignment;
  let calls = [];
  const officer = { id: 'officer', name: 'Test Officer', email: 'officer@example.com', status: 'Active' };
  const church = { id: 'central', name: 'Central Church', district_id: 'chiraa', status: 'Active', meeting_times: [] };
  const department = { id: 'ay', name: 'AY', full_name: 'Adventist Youth', status: 'Active' };
  const respond = (data, meta) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ data, ...(meta ? { meta } : {}) }) });
  globalThis.fetch = async (url, options = {}) => {
    const parsed = new URL(url, 'http://localhost');
    const path = parsed.pathname.replace('/api/v1', '');
    calls.push({ path, query: parsed.searchParams, options });
    if (options.method && options.method !== 'GET') return respond({ id: 'server-created-id', ...JSON.parse(options.body || '{}'), revision: 2 });
    if (path === '/auth/session') return respond({ officer });
    if (path === '/me') return respond(officer);
    if (path === '/me/assignments' || path === '/role-assignments') return respond([assignment]);
    if (path === '/me/context') return respond({ assignmentId: assignment.id, periodId: '2026-12' });
    if (path === '/me/capabilities') return respond({});
    if (path === '/districts') return respond([{ id: 'chiraa', name: 'Chiraa District' }]);
    if (path === '/congregations') return respond([church]);
    if (path === '/departments') return respond([department]);
    if (path === '/reporting-periods') return respond([{ id: '2026-12', label: 'December 2026', status: 'Open' }]);
    if (path === '/reporting-quarters') return respond([{ id: '2026-Q4', label: 'Q4 2026' }]);
    if (path === '/public/site' || path === '/settings') return respond({ districtLabel: 'Chiraa District', supportEmail: 'support@example.com', showReminders: true });
    if (path === '/officers') {
      if (parsed.searchParams.get('page') === '2') return respond([{ ...officer, id: 'second' }], { page: 2, pageSize: 1, total: 2 });
      return respond([officer], { page: 1, pageSize: 1, total: 2 });
    }
    if (path === '/dashboard/overview') return respond({ cards: {} });
    if (path.includes('pastor-reports')) return respond({ clerkReports: [], treasuryReports: [] });
    if (path.includes('clerk-compilation')) return respond({ rows: [], totals: {}, average: 0, coverage: '0/0', reports: [] });
    if (path.includes('treasury-consolidation')) return respond({ rows: [], figures: {}, totals: {}, coverage: '0/0' });
    if (path.endsWith('/clerk-figures') || path === '/treasury/figures') return respond({});
    if (path.includes('/departments/') && !path.includes('inbox')) return respond({ visits: 0, reports: 0, programmes: {} });
    return respond([]);
  };
  let routeCount = 0;
  try {
    for (const role of roles) {
      assignment = { id: `assignment-${role}`, officerId: officer.id, role, districtId: 'chiraa', churchId: role.startsWith('local-') ? 'central' : null, departmentId: role.includes('department-leader') ? 'ay' : null, status: 'Active' };
      const state = await loadWorkspace({ officer, context: { periodId: '2026-12' }, assignments: [assignment] }, assignment);
      assert.equal(state.session.role, role);
      if (role === 'system-admin') assert.equal(state.officers.length, 2, 'All API pages must be loaded');
      const routes = navigationFor(role, state).flatMap(group => group.items).filter(item => item.path && !item.path.startsWith('wcm')).map(item => item.path);
      for (const route of [...new Set([...routes, 'profile', 'notifications'])]) {
        const root = createRoot(document.getElementById('root'));
        try {
          await act(async () => {
            root.render(<MemoryRouter initialEntries={[`/cdsdac/${route}`]}><Routes><Route path="/cdsdac/*" element={<DashboardApp />} /></Routes></MemoryRouter>);
            await new Promise(resolve => setTimeout(resolve, 20));
          });
          for (let attempt = 0; attempt < 8 && (!document.querySelector('main') || document.body.textContent.includes('Loading live records')); attempt++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
          assert.ok(document.querySelector('main'), `${role}: ${route} should load`);
          assert.ok(!document.body.textContent.includes('Loading live records'), `${role}: ${route} must finish loading`);
          assert.ok(!document.body.textContent.includes('Unsupported action'), `${role}: ${route}`);
          routeCount++;
        } finally { await act(async () => root.unmount()); }
      }
      const actions = {
        'local-church-clerk': [
          { type: 'member', value: { name: 'Member', email: '', status: 'Active', joinedOn: '2026-12-01' } },
          { type: 'clerk.baptism', value: { memberId: 'member', date: '2026-12-01' } },
          { type: 'clerk.attendance', value: { date: '2026-12-01', adults: '12', children: '4', visitors: '2' } },
          { type: 'clerk.report.save', value: { churchId: 'central', quarter: '2026-Q4', figures: { registeredMembers: '10' }, narrative: 'Quarterly report' }, submit: true },
        ],
        'district-clerk': [{ type: 'clerk.report.review', reportId: 'report', outcome: 'received', note: '' }],
        'local-treasurer': [
          { type: 'treasury.entry.save', value: { kind: 'Receipt', amount: '25.50', date: '2026-12-01', category: 'Offering' } },
          { type: 'treasury.report.save', value: { churchId: 'central', periodId: '2026-12', summary: 'Monthly report' }, submit: true },
        ],
        'district-treasury': [{ type: 'treasury.report.review', reportId: 'report', outcome: 'received', note: '' }],
        'local-department-leader': [
          { type: 'programme', value: { churchId: 'central', departmentId: 'ay', title: 'Youth fellowship', date: '2026-12-12', status: 'Completed', expectedAttendance: '10' } },
          { type: 'report', value: { programmeId: 'programme', month: '2026-12', attendance: '10', summary: 'Summary', outcomes: 'Outcomes', nextSteps: 'Next' }, submit: true },
        ],
        'district-department-leader': [{ type: 'review', reportId: 'report', status: 'Approved', note: '' }],
      }[role] || [];
      for (const action of actions) {
        let refreshed = false;
        const start = calls.length;
        await persist(action, state, async () => { refreshed = true; });
        assert.ok(refreshed, `${role}: ${action.type} refreshes after save`);
        const writes = calls.slice(start).filter(call => call.options.method && call.options.method !== 'GET');
        assert.ok(writes.length > 0, `${role}: ${action.type} sends a mutation`);
        if (action.submit) assert.ok(writes.at(-1).path.endsWith('/submit'));
        for (const write of writes.filter(call => /submit|review|treasury\/entries/.test(call.path))) assert.ok(write.options.headers['Idempotency-Key']);
      }
      if (role === 'system-admin') {
        const saved = await persist({ type: 'officer.save', value: { name: 'New Officer', email: 'new@example.com', password: 'test-password-123' } }, state, async () => {});
        assert.equal(saved.id, 'server-created-id');
        const congregation = await persist({ type: 'congregation.save', value: { name: 'New Church', meetingTimes: 'Saturday' } }, state, async () => {});
        assert.equal(congregation.id, 'server-created-id');
        const payload = JSON.parse(calls.findLast(call => call.path === '/congregations' && call.options.method === 'POST').options.body);
        assert.equal(payload.districtId, 'chiraa');
        assert.deepEqual(payload.meetingTimes, ['Saturday']);
      }
    }
    console.log(`Dashboard API checks passed: ${roles.length} roles, ${routeCount} page views, pagination and server-issued IDs.`);
  } finally { dom.window.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
