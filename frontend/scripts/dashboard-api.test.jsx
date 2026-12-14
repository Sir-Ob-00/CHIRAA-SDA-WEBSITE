import assert from 'node:assert/strict';
import React, { act } from 'react';
import { JSDOM } from 'jsdom';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import DashboardApp from '../src/dashboard/DashboardApp';
import { loadWorkspace, persist } from '../src/dashboard/workspace/WorkspaceContext';
import { navigationFor } from '../src/dashboard/demo/navigation';
import { renderToStaticMarkup } from 'react-dom/server';
import { WebsiteAccessStatus } from '../src/dashboard/pages/admin/WebsitePermissions';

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
  const officer = { id: 'officer', name: 'Test Officer', email: 'officer@example.com', status: 'Active', congregation_id: null, notes: null, revision: 3 };
  const websiteStatus = (assignments = [], grants = [], account = officer) => renderToStaticMarkup(<WebsiteAccessStatus officer={account} assignments={assignments} grants={grants} />);
  assert.match(websiteStatus(), /No website access/);
  assert.match(websiteStatus([], [{ status: 'Revoked', permission: 'district-editor' }]), /No website access/);
  assert.match(websiteStatus([], [{ status: 'Active', permission: 'district-editor' }]), /Website access granted.*can edit and publish/s);
  assert.match(websiteStatus([], [{ status: 'Active', permission: 'local-contributor' }]), /Website access granted.*preview website content only/s);
  assert.match(websiteStatus([{ officerId: officer.id, role: 'system-admin', status: 'Active' }]), /Website access granted.*no additional grant is needed/s);
  assert.match(websiteStatus([], [{ status: 'Active', permission: 'district-editor' }], { ...officer, status: 'Suspended' }), /Website access blocked/);
  const church = { id: 'central', name: 'Central Church', district_id: 'chiraa', status: 'Active', meeting_times: [] };
  const department = { id: 'ay', name: 'AY', full_name: 'Adventist Youth', status: 'Active' };
  const departments = [department];
  const respond = (data, meta) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ data, ...(meta ? { meta } : {}) }) });
  globalThis.fetch = async (url, options = {}) => {
    const parsed = new URL(url, 'http://localhost');
    const path = parsed.pathname.replace('/api/v1', '');
    calls.push({ path, query: parsed.searchParams, options });
    if (path === '/departments' && options.method === 'POST') {
      const created = { id: 'server-created-department', ...JSON.parse(options.body), status: 'Active', revision: 1 };
      departments.push(created);
      return respond(created);
    }
    if (options.method && options.method !== 'GET') return respond({ id: 'server-created-id', ...JSON.parse(options.body || '{}'), revision: 2 });
    if (path === '/auth/session') return respond({ officer });
    if (path === '/me') return respond(officer);
    if (path === '/me/assignments' || path === '/role-assignments') return respond([assignment]);
    if (path === '/me/context') return respond({ assignmentId: assignment.id, periodId: '2026-12' });
    if (path === '/me/capabilities') return respond({});
    if (path === '/districts') return respond([{ id: 'chiraa', name: 'Chiraa District' }]);
    if (path === '/congregations') return respond([church]);
    if (path === '/departments') return respond(departments);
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
      for (const route of [...new Set([...routes, 'profile', 'notifications', ...(role === 'system-admin' ? ['officers/officer'] : [])])]) {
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
          if (role === 'system-admin' && route === 'departments') {
            const addButton = [...document.querySelectorAll('button')].find(button => button.textContent.includes('Add department'));
            assert.ok(addButton, 'Administrators can add departments');
            await act(async () => addButton.click());
            const form = document.querySelector('dialog form');
            assert.ok(form, 'Add department opens a form');
            await act(async () => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
            assert.match(document.querySelector('dialog').textContent, /Enter a department name and full name/);
            const setValue = async (element, value) => {
              const prototype = element.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
              await act(async () => {
                Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value);
                element.dispatchEvent(new window.Event('input', { bubbles: true }));
              });
            };
            await setValue(form.querySelectorAll('input')[0], 'Health');
            await setValue(form.querySelectorAll('input')[1], 'Health Ministries');
            await setValue(form.querySelector('textarea'), 'Community health outreach.');
            await act(async () => form.querySelector('input[aria-label="Violet"]').click());
            assert.match(form.textContent, /Selected: Violet/);
            assert.equal(form.querySelector('article').style.getPropertyValue('--department-color'), '#7c3aed');
            await act(async () => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
            const createCall = calls.findLast(call => call.path === '/departments' && call.options.method === 'POST');
            assert.deepEqual(JSON.parse(createCall.options.body), { name: 'Health', fullName: 'Health Ministries', notes: 'Community health outreach.', color: '#7c3aed' });
            assert.match(document.querySelector('main').textContent, /Health Ministries/);
            assert.match(document.querySelector('main').textContent, /Community health outreach/);
          }
          if (role === 'system-admin' && route === 'officers/officer') {
            const grantButton = [...document.querySelectorAll('button')].find(button => button.textContent === 'Grant WCM access');
            assert.ok(grantButton, 'Admin officer detail provides WCM grant controls');
            await act(async () => grantButton.closest('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
            const grantCall = calls.findLast(call => call.path === '/content-assignments' && call.options.method === 'POST');
            assert.ok(grantCall);
            assert.deepEqual(JSON.parse(grantCall.options.body), { officerId: 'officer', permission: 'district-editor' });
            const editButton = [...document.querySelectorAll('button')].find(button => button.textContent === 'Edit account');
            const warnings = [];
            const originalError = console.error;
            try {
              console.error = (...args) => warnings.push(args.join(' '));
              await act(async () => editButton.click());
            } finally { console.error = originalError; }
            assert.ok(!warnings.some(warning => /should not be null|uncontrolled/.test(warning)), 'Nullable officer fields render without React control warnings');
            const editForm = document.querySelector('dialog form');
            assert.equal(editForm.querySelector('select').value, '');
            await act(async () => editForm.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
            const editCall = calls.findLast(call => call.path === '/officers/officer' && call.options.method === 'PATCH');
            assert.deepEqual(JSON.parse(editCall.options.body), { name: 'Test Officer', email: 'officer@example.com', status: 'Active', congregationId: '', notes: '' });
            await act(async () => [...document.querySelectorAll('button')].find(button => button.textContent === 'Edit account').click());
            const roleSelect = document.querySelector('dialog select[aria-label="Role"]');
            assert.ok(roleSelect, 'The officer form includes editable role and scope');
            await act(async () => { roleSelect.value = 'district-department-leader'; roleSelect.dispatchEvent(new window.Event('change', { bubbles: true })); });
            const departmentSelect = document.querySelector('dialog select[aria-label="Department scope"]');
            assert.ok(departmentSelect);
            await act(async () => { departmentSelect.value = 'ay'; departmentSelect.dispatchEvent(new window.Event('change', { bubbles: true })); });
            await act(async () => departmentSelect.closest('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })));
            const roleEdit = calls.findLast(call => call.path === `/role-assignments/${assignment.id}` && call.options.method === 'PATCH');
            assert.ok(roleEdit, 'Edited roles are persisted using the assignment update endpoint');
            assert.deepEqual(JSON.parse(roleEdit.options.body), { role: 'district-department-leader', districtId: 'chiraa', churchId: '', departmentId: 'ay' });
          }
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
        await persist({ type: 'officer.save', value: { id: 'officer-district-ay-leader', revision: 5, name: 'Department Officer', email: 'leader@example.com', status: 'Active', congregationId: null, notes: null, createdAt: '2026-12-01', password: 'not-for-edit' } }, state, async () => {});
        const officerEdit = calls.findLast(call => call.path === '/officers/officer-district-ay-leader' && call.options.method === 'PATCH');
        assert.deepEqual(JSON.parse(officerEdit.options.body), { name: 'Department Officer', email: 'leader@example.com', status: 'Active', congregationId: '', notes: '' });
        assert.equal(officerEdit.options.headers['If-Match'], '"rev-5"');
        const congregation = await persist({ type: 'congregation.save', value: { name: 'New Church', meetingTimes: 'Saturday' } }, state, async () => {});
        assert.equal(congregation.id, 'server-created-id');
        const payload = JSON.parse(calls.findLast(call => call.path === '/congregations' && call.options.method === 'POST').options.body);
        assert.equal(payload.districtId, 'chiraa');
        assert.deepEqual(payload.meetingTimes, ['Saturday']);
        await persist({ type: 'congregation.save', value: { id: 'central', revision: 4, name: 'Central Church', code: 'CENTRAL', address: null, email: null, notes: null, location: null, meetingTimes: null } }, state, async () => {});
        const editCall = calls.findLast(call => call.path === '/congregations/central' && call.options.method === 'PATCH');
        assert.deepEqual(JSON.parse(editCall.options.body), { name: 'Central Church', code: 'CENTRAL', address: '', email: '', notes: '', location: '', meetingTimes: [] });
        assert.equal(editCall.options.headers['If-Match'], '"rev-4"');
      }
    }
    console.log(`Dashboard API checks passed: ${roles.length} roles, ${routeCount} page views, pagination and server-issued IDs.`);
  } finally { dom.window.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
