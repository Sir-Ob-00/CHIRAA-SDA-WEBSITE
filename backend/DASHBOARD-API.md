# Dashboard API integration

All endpoints use `/api/v1`. Dashboard records require an authenticated,
active officer and active role assignment. The frontend loads records through
`WorkspaceContext`, converts database field names and dates, and follows list
pagination. Mutations wait for their response before refreshing records.

| Role | Main API groups |
| --- | --- |
| System administrator | officers, role-assignments, congregations, departments, settings, audit-events, members, programmes, programme-reports, finance |
| District pastor | district pastor-reports, reporting-status, activity, programmes, submitted programme reports |
| District clerk | membership-statistics, clerk-inbox, clerk-compilation, membership-transfers, programmes and reports |
| Local church clerk | members, baptisms, attendance-records, membership-transfers, clerk-figures, clerk-reports, programmes and reports |
| District treasury | treasury-inbox, treasury-summaries, treasury-consolidation and report review |
| Local treasurer | treasury entries, documents, figures, reports and submission |
| District department leader | department overview, attendance-summary, report-inbox, district programmes and reports |
| Local department leader | department overview, attendance-summary, local programmes and reports |

Shared account endpoints cover profile, assignments, active context and
notifications. WCM permissions and endpoints are documented separately in WCM.md.
The Supporting Documents and Transfer Tracker pages currently display their
existing registers; this integration does not introduce document uploads or a
new transfer approval workflow.

Account creation requires an explicit initial password of at least 12 characters.
Account edits include email and suspension. Saved accounts and congregations use
server-issued IDs. District programmes are represented as `churchId: 'district'`
in the UI and nullable congregation IDs in PostgreSQL.

Report and financial writes use an Idempotency-Key. A transaction-scoped advisory
lock serializes matching keys; a previously completed key returns 409
DUPLICATE_REQUEST. Existing report revisions and status-transition checks apply.
Programme detail, edit, submit, review and history routes enforce congregation
and department scope. District and congregation URL parameters are checked
against the active assignment.

## Verification

- Frontend `npm test`: API-backed rendering for eight roles and 60 page views,
  request contracts for creation, submission and review, pagination,
  server-issued IDs, WCM content tests and public-page tests.
- Backend `npm test`: authentication, active assignment and suspension checks,
  denied cross-scope mutations, idempotency guard, WCM and media tests.
- `node src/scripts/check-dashboard-reads.js`: read-only endpoint audit using
  real data and synthetic test sessions scoped to existing assignments. No
  sessions or business records are written. Missing role fixtures use a
  synthetic assignment for read verification only.

Automated mutation tests use isolated adapters. They do not establish that every
production write workflow has been exercised against the live database. The
latest live recheck encountered connection resets and DNS failures; rerun the
read-only audit once database connectivity is stable.
