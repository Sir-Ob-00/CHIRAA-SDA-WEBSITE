import request from 'supertest';
import { createApp } from '../app.js';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

// Read-only contract audit: synthetic sessions use real existing assignments.
const query = pool.query.bind(pool);
try {
  const result = await query("SELECT * FROM role_assignments WHERE status='Active'");
  const assignments = [...new Map(result.rows.map(row => [row.role, row])).values()];
  const roles = ['system-admin','district-pastor','district-clerk','local-church-clerk','district-treasury','local-treasurer','district-department-leader','local-department-leader'];
  for (const role of roles.filter(role => !assignments.some(a => a.role === role))) {
    const base = result.rows.find(a => a.district_id) || result.rows[0];
    if (!base) throw new Error('An existing assignment is required for read checks.');
    assignments.push({ ...base, id: `read-scope-${role}`, role, church_id: role.startsWith('local-') ? base.church_id : null });
  }
  env.nodeEnv = 'test';
  pool.query = async (sql, params = []) => {
    if (/FROM sessions s/.test(sql) && String(params[0]).startsWith('read-check:')) {
      const assignment = assignments.find(row => row.id === params[0].slice(11));
      return { rows: assignment ? [{ id: 'read-check', officer_id: assignment.officer_id, assignment_id: assignment.id }] : [], rowCount: assignment ? 1 : 0 };
    }
    if (/FROM role_assignments/.test(sql) && String(params[1]).startsWith('read-scope-')) { const row=assignments.find(a=>a.id===params[1]); return { rows: row ? [row] : [], rowCount: row ? 1 : 0 }; }
    return query(sql, params);
  };
  const app = createApp();
  let failures = 0;
  for (const a of assignments) {
    const district = a.district_id || 'chiraa';
    const period = new Date().toISOString().slice(0, 7);
    const quarter = `${period.slice(0, 4)}-Q${Math.ceil(Number(period.slice(5, 7)) / 3)}`;
    const paths = ['/districts', '/congregations', '/departments', '/reporting-periods', '/reporting-quarters', '/me/notifications', '/me/content-assignments', `/dashboard/overview?periodId=${period}&quarter=${quarter}`, '/programmes'];
    const role = a.role;
    if (role === 'system-admin') paths.push('/officers', '/role-assignments', '/audit-events', '/settings', '/members', '/programme-reports', '/finance/entries', '/finance/summary');
    if (role === 'local-church-clerk') paths.push('/members', '/baptisms', '/attendance-records', '/membership-transfers', '/clerk-reports', `/congregations/${a.church_id}/clerk-figures?quarter=${quarter}`, '/programme-reports');
    if (role === 'district-clerk') paths.push(`/membership-statistics?quarter=${quarter}`, `/districts/${district}/clerk-inbox?quarter=${quarter}`, `/districts/${district}/clerk-compilation?quarter=${quarter}`, '/membership-transfers');
    if (role === 'district-pastor') paths.push(`/districts/${district}/pastor-reports?quarter=${quarter}`, `/districts/${district}/reporting-status?periodId=${period}&quarter=${quarter}`, `/districts/${district}/activity`);
    if (role === 'local-treasurer') paths.push(`/treasury/entries?periodId=${period}`, `/treasury/documents?periodId=${period}`, `/treasury/figures?churchId=${a.church_id}&periodId=${period}`, '/treasury/reports');
    if (role === 'district-treasury') paths.push(`/districts/${district}/treasury-inbox?periodId=${period}`, `/districts/${district}/treasury-summaries?periodId=${period}`, `/districts/${district}/treasury-consolidation?periodId=${period}`);
    if (role.includes('department-leader')) paths.push(`/departments/${a.department_id}/overview?periodId=${period}`, `/departments/${a.department_id}/attendance-summary?periodId=${period}`, role === 'district-department-leader' ? `/departments/${a.department_id}/report-inbox?periodId=${period}` : '/programme-reports');
    await Promise.all(paths.map(async path => {
      const response = await request(app).get(`/api/v1${path}`).set('Cookie', `${env.sessionCookieName}=read-check:${a.id}`);
      if (response.status !== 200) { failures++; console.log(JSON.stringify({ role, path, status: response.status, error: response.body.error?.message })); }
    }));
    console.log(`Checked ${role}: ${paths.length} read endpoints.`);
  }
  console.log(`Dashboard read failures: ${failures}`);
  if (failures) process.exitCode = 1;
} finally { pool.query = query; await pool.end(); }
