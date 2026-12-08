# Website and dashboard endpoint specification

This document inventories the existing frontend routes and proposes the HTTP APIs
needed to connect the entire application to a backend. **The `/api/v1` endpoints
below are a backend implementation contract, not endpoints already implemented
or tested against a server.**

The repository currently contains a React/Vite frontend. Operational demo data is
stored under `chiraa.role-demo.v1` in browser `localStorage`; WCM content is stored
separately under `chiraa.website-content.v1`. Both persist across refreshes. The
demo login does not authenticate, and role switching is not server authorization.
The only existing external HTTP integration found is the daily verse request
described below. Static images, logos and bundled videos are served as assets.

## 1. Scope and conventions

- Base URL: `/api/v1`. All paths in API tables are relative to this base.
- `Required` means needed to back an existing screen/action or production login.
  It does not mean implemented. `Extension` means a feature without a completed
  frontend workflow; keep it separate from the initial integration.
- JSON requests/responses, except multipart uploads, file downloads and callbacks.
- IDs are opaque strings. Examples such as `cedar`, `ay` and `r1` are demo IDs.
- Dates: `YYYY-MM-DD`; timestamps: UTC ISO 8601; monthly periods: `YYYY-MM`;
  clerk quarters: `YYYY-Q1` through `YYYY-Q4`.
- Use `churchId` for the congregation identifier, matching the current models.
  `districtId`, `departmentId`, `periodId` and `quarter` are distinct fields.
- District-wide programmes/reports should use `scope: "district"`,
  `churchId: null` and a real `districtId`. Congregational records use
  `scope: "congregation"` and a real `churchId`. The frontend adapter must map
  the demo's `churchId: "district"` sentinel; it is not a real congregation.
- Money: currency `GHS`; transport exact decimal strings such as `"1095.00"`
  and calculate with decimal/integer-minor-unit arithmetic. Adapt the demo's
  numeric money fields at the API boundary.
- Counts are non-negative integers. Dates must be valid calendar dates.
- `GET` never submits, approves, marks received or modifies records.

### Lists, filtering and responses

List endpoints accept `page` (default 1), `pageSize` (default 25, maximum 100),
`search`, `sortBy` and `sortDirection=asc|desc` where meaningful. Allowlist sort
fields per resource. Filters listed in the tables are additional parameters.
`status` is an exact status value; for multiple statuses, repeat the parameter.
Encode spaces in status values normally. Filter before paginating.

```json
{
  "data": [{ "id": "record-id" }],
  "meta": {
    "page": 1,
    "pageSize": 25,
    "total": 1,
    "scope": { "assignmentId": "assignment-id", "churchId": "cedar" },
    "periodId": "2026-12"
  }
}
```

Single resources and aggregate responses use `{ "data": ... }`. Aggregates must
include applied scope, period/quarter, source (`live` or `submittedSnapshot`),
coverage and calculation rules. Summary totals cover the entire filtered result,
not just one page. Do not present missing reports as zero attendance or zero giving.

Use `201 Created` with `Location` for creation, `200 OK` for reads/updates and
workflow actions, and `204 No Content` for successful no-body operations.
Standard errors:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A correction note is required.",
    "fields": { "note": "Required when requesting correction." },
    "requestId": "request-id"
  }
}
```

| HTTP status | Meaning |
| --- | --- |
| 400 | Malformed JSON, unsupported filter or invalid query syntax. |
| 401 | Missing/expired authenticated session. |
| 403 | Authenticated actor lacks the action or requested scope. |
| 404 | Resource does not exist, or a protected resource must not be disclosed. |
| 409 | Duplicate natural key or invalid workflow transition. |
| 412 | Stale `If-Match` revision. |
| 413 / 415 | Oversized upload / unsupported media type, for upload extensions. |
| 422 | Field validation failed. |
| 429 | Rate limit exceeded; include `Retry-After`. |
| 500 / 503 | Unexpected failure / temporary dependency outage. |

Return an `ETag`/revision on mutable resources and require `If-Match` on edits,
submission, review and delete operations. Require an `Idempotency-Key` for report
submission/review and financial-entry creation so retries do not duplicate events.
Append history, update the resource, preserve submission snapshots and write audit
events in one transaction. Actors, timestamps, ownership and totals are server-owned.

## 2. Identity, roles and scope

There are exactly eight officer roles. Website permissions supplement the officer
account; they must not become ninth or tenth officer roles.

| Role ID | Operational scope and capabilities to preserve |
| --- | --- |
| `system-admin` | Directories, officers, independent role assignments, audit, settings, existing generic operations and WCM. This does not automatically give the current clerk/treasury workflow review actions. |
| `district-pastor` | District overview, congregation summaries, shared calendar and reports. Aggregate membership/treasury views; department report review, including district-wide department reports. |
| `district-clerk` | District membership statistics, clerk inbox/review, received-report compilation and read-only transfer tracker; existing generic programme/report capabilities. |
| `local-church-clerk` | Own congregation's members, baptisms, service attendance, transfer register and quarterly report draft/submission/correction; existing generic programme/report capabilities. |
| `district-treasury` | District treasury summaries, treasury inbox/review and consolidation, without individual giver details. |
| `local-treasurer` | Own congregation's receipts, expenses, supporting-document references and monthly treasury report preparation/submission. |
| `district-department-leader` | Selected department across district congregations, local department report inbox/review, district-wide programmes and district department reports. Cannot review their own district-wide reports. |
| `local-department-leader` | Selected congregation AND department: programmes, reported attendance and programme-report draft/submission/correction. |

An officer can hold multiple scoped assignments. Revoking one assignment must not
revoke the others. Validate active officer status and assignment ownership on every
request. The active assignment may be sent as `X-Assignment-Id`; it is a selector
among assignments belonging to the authenticated actor, never proof of permission.
Filters may narrow authorized scope, never expand it. Check detail IDs and related
IDs as well as list queries. Inaccessible drafts and giver/member details must not
leak through counts, exports, notifications, histories or aggregate endpoints.

`local-contributor` content permission currently means read-only WCM preview.
`district-editor` means the designated officer can use existing WCM writes.
System Administrator retains WCM access. Content grants follow the officer across
their assignments; they do not change operational role or congregation scope.

### Authentication and shared account endpoints — Required

Authentication endpoints are production foundations; the demo has no credentials.
Use one server-managed session model consistently, for example secure HttpOnly
cookies with CSRF protection on mutations. Do not accept a client-selected role as
an authentication credential. No public self-registration is implied.

| Method | Endpoint | Access / request and result |
| --- | --- | --- |
| POST | `/auth/login` | Credentials `{email,password}`; establish session for an active account. Return officer and available assignment IDs, not arbitrary role escalation. |
| GET | `/auth/session` | Current session, officer ID and expiry, or 401. |
| POST | `/auth/logout` | Invalidate current session. |
| GET | `/me` | Current officer profile and account status. |
| PATCH | `/me` | Editable profile fields, currently `{name}`. Email/account-status/assignment changes use administrator operations. |
| GET | `/me/assignments` | Active authorized assignments and their district/church/department scope. |
| GET | `/me/context` | Current assignment and selected period/quarter, if preferences are persisted server-side. |
| PATCH | `/me/context` | `{assignmentId,periodId}`; validate ownership and valid reporting period. Scope comes from the assignment. |
| GET | `/me/capabilities` | Server-derived sidebar/actions and content permissions for the active assignment/officer. |
| GET | `/notifications` | Current officer's authorized notifications; filters `unread`, `periodId`, `quarter`. |
| PATCH | `/notifications/{notificationId}` | `{read:true}`; mark only this officer's notification read. |
| POST | `/notifications/read-all` | Mark the current officer's authorized notification set read; optional period filter. |

Password recovery, account activation/invitations, session refresh and MFA are
deployment decisions, listed as extensions below rather than claimed demo features.

## 3. Public website APIs — Required

These endpoints expose visitor-safe website content only. Public website events
are WCM content cards; dashboard programmes are operational records. They are not
automatically the same collection, and private programme/report data must not be
published just because its date appears on the district calendar.

| Method | Endpoint | Purpose / response |
| --- | --- | --- |
| GET | `/public/site` | Public branding/configuration, church name, public contact details and worship information. Exclude private settings. |
| GET | `/public/navigation` | Navbar and footer trees, including custom-page placements. |
| GET | `/public/content/{sectionId}` | Saved visitor-visible content for one existing built-in section. |
| GET | `/public/pages/resolve?path=/our-story` | Resolve an exact canonical custom-page path; return content or 404. Nested paths must work. |
| GET | `/public/verse-of-the-day` | Optional first-party replacement for the existing direct third-party call; return `{text,reference,source,date}` with a cached/configured fallback. |

Allowed built-in `sectionId` values are `home`, `about`, `departments`, `youth`,
`women`, `men`, `children`, `music`, `events`, `sermons`, `gallery`, `contact`,
`navbar` and `footer`. The `home` object contains nine configurable sections;
the existing Home hero is outside WCM. Donate currently has a static placeholder,
not a WCM content object or payment form.

`GET /public/content/events` serves the combined Events & Announcements content;
`sermons` and `gallery` serve their existing card structures. Separate article,
event-booking and sermon-download APIs are not required by the current frontend.
Public reads may use cache validators; invalidate the relevant content/navigation
cache after successful WCM writes. Never publicly cache authenticated API responses.

### Existing external request

`src/website/api/verseApi.js` currently calls:

```text
GET https://labs.bible.org/api/?passage=votd&type=json
```

The adapter reads the first array item's `text`, `bookname`, `chapter` and `verse`,
then returns `{text,reference}`. It currently returns fallback text on failure.
This is an observed code integration, not a guarantee of provider availability.
If replaced with the first-party verse endpoint, retain manual/configured verses
when `home.verse.useDailyVerse` is false and avoid making site rendering depend on
the provider being online.

## 4. System administration and shared directories — Required

| Method | Endpoint | Access / fields / filters |
| --- | --- | --- |
| GET | `/roles` | Authenticated; return exactly the eight role definitions and required scope fields. |
| GET | `/districts` | Authorized district selector; current demo has Chiraa District. |
| GET | `/districts/{districtId}` | Authorized district metadata. |
| GET | `/congregations` | Authorized directory; `districtId`, `search`, `status`. Local roles receive only authorized congregation choices. |
| GET | `/congregations/{churchId}` | Authorized details; redact fields not needed by the requesting role. |
| POST | `/congregations` | System Administrator; create directory record. |
| PATCH | `/congregations/{churchId}` | System Administrator; edit directory fields/status, retain related records. |
| GET | `/departments` | Authorized directory; `search`, `status` if supported. Includes AY and Sabbath School. |
| GET | `/departments/{departmentId}` | Department description and authorized district/local officer assignments. |
| GET | `/officers` | System Administrator; `search`, `status`, `churchId`, `role`. Accounts and officers share this resource. |
| GET | `/officers/{officerId}` | System Administrator; officer, role assignments and content assignments. |
| POST | `/officers` | System Administrator; create officer/account profile, not an implicit login invitation. |
| PATCH | `/officers/{officerId}` | System Administrator; edit profile or `Active`/`Suspended` status. |
| GET | `/role-assignments` | System Administrator; `officerId`, `role`, `districtId`, `churchId`, `departmentId`, `status`. |
| POST | `/role-assignments` | System Administrator; `{officerId,role,districtId,churchId,departmentId}`. Validate role-specific scope. |
| POST | `/role-assignments/{assignmentId}/revoke` | System Administrator; `{reason}`. Preserve history and other assignments. |
| GET | `/audit-events` | System Administrator; `entityType`, `entityId`, `actorId`, `from`, `to`, `search`. Append-only log. |
| GET | `/audit-events/{eventId}` | System Administrator; actor, timestamp, action, entity, before/after values. |
| GET | `/settings` | System Administrator; district label, support email and reminder preferences. |
| PATCH | `/settings` | System Administrator; `{districtLabel,supportEmail,showReminders}`. |
| GET | `/reporting-periods` | Authenticated; `status`, `year`; monthly IDs, labels, bounds and status. |
| GET | `/reporting-quarters` | Authenticated; `year`; quarter IDs, labels, bounds and associated period IDs. |

Congregation fields: `name`, `code`, `districtId`, `location`, `address`, `email`,
`meetingTimes`, `status` (`Active`/`Inactive`), `notes`. Names/codes must be unique
within the chosen district. Officer fields: `name`, `email`, `congregationId`,
`status` (`Active`/`Suspended`), `notes`; validate unique email. A home congregation
does not itself grant an operational assignment. The demo restricts entered email
addresses to `example.com`; that is a demo convention, not a production constraint.

Role-assignment statuses are `Active` and `Revoked`; include `assignedAt`,
`revokedAt`, `revokeReason`. Reject duplicate active officer/role/scope combinations.
Derive the audit actor from the authenticated session. There is no audit-edit or
audit-delete endpoint, and no directory-delete action in the current UI.

## 5. Overview, congregation summaries and calendar — Required

These are read models over the shared resources, not separate copies of reports.

| Method | Endpoint | Access / filters / result |
| --- | --- | --- |
| GET | `/dashboard/overview` | All eight roles; `periodId` or `quarter`; role-appropriate cards, scope label and record/report counts. |
| GET | `/districts/{districtId}/reporting-status` | Pastor; `periodId`, `quarter`; per-congregation clerk, treasury and department statuses. Distinguish missing from draft. |
| GET | `/congregations/{churchId}/summary` | Authorized summary readers; `periodId`, `quarter`; membership, service attendance, department activity and sample treasury summary with source labels. |
| GET | `/districts/{districtId}/activity` | Pastor; `periodId`, `limit`; recent visible submission/review history, newest first. Exclude private draft edits. |
| GET | `/calendar` | Authorized dashboard readers; `districtId`, `churchId`, `departmentId`, `periodId`, `from`, `to`, `status`, `scope`; shared programmes in date order. |
| GET | `/districts/{districtId}/pastor-reports` | Pastor; `churchId`, `periodId`, `quarter`; combined summaries and shared department reports, with no individual giving/member detail. |

The calendar may be implemented as a filtered projection of `/programmes` rather
than a second physical service. Upcoming means `Planned` on/after the relevant
current date within the selected period; historical/completed entries remain
available in the full calendar. Return the timezone used for this calculation.

Pastor membership/quarterly attendance uses the submitted clerk snapshot when
available. If no non-draft clerk report exists, the current demo shows live register
figures and labels that source. Monthly service records remain a separate measure.
Pastor treasury figures come only from non-draft submitted treasury snapshots.
Local department drafts do not appear as shared department activity.

## 6. Membership, baptisms, transfers and service attendance — Required

| Method | Endpoint | Access / fields / filters |
| --- | --- | --- |
| GET | `/members` | System Administrator or own-congregation Local Church Clerk; `churchId`, `departmentId`, `search`, `status`. |
| GET | `/members/{memberId}` | Same scoped readers; individual detail. |
| POST | `/members` | System Administrator or scoped Local Church Clerk; member fields below. |
| PATCH | `/members/{memberId}` | Same scoped writers; edit existing member. |
| GET | `/baptisms` | Local Church Clerk, own congregation; `churchId`, `quarter`, `from`, `to`, `allHistory`. |
| POST | `/baptisms` | Local Church Clerk; `{churchId,memberId,date,notes}`. |
| GET | `/attendance-records` | Local Church Clerk; own congregation's service records; `churchId`, `quarter`, `from`, `to`, `service`, `allHistory`. |
| POST | `/attendance-records` | Local Church Clerk; `{churchId,date,service,adults,children,visitors,notes}`. |
| GET | `/membership-transfers` | Local Church Clerk or District Clerk; `churchId`, `quarter`, `direction`, `status`, `allHistory`. District projection omits personal member detail. |
| GET | `/membership-statistics` | District Clerk; `districtId`, `churchId`, `quarter`; live congregation-level aggregates. |
| GET | `/congregations/{churchId}/clerk-figures` | Own-congregation Local Church Clerk or authorized district aggregate reader; `quarter`; live figures for overview or refreshing a local draft. |

Member fields: `churchId`, `departmentId`, `name`, `email`, `status`
(`Active`/`Inactive`), `joinedOn`, `notes`. District Clerk and Pastor dashboards
use aggregates, not `/members` as a source for personally identifiable records.

One baptism per member in the current model; the member must belong to the
selected congregation. Recording baptism or transfer does not automatically
create, move or change a membership record. Transfer statuses are `Recorded`,
`In progress`, `Completed`, `Withdrawn`; there is no transfer approval flow.
The existing transfer UI is read-only, so transfer mutation endpoints are extensions.

Service values: `Sabbath School`, `Divine Service`, `Midweek`. Enforce uniqueness
of `(churchId,date,service)`. Attendance total is `adults + children + visitors`;
visitors are a separate count and must not also be counted as congregation adults
or children. Attendance visits are not unique people.

Quarterly `figures` fields:

```json
{
  "openingMembers": 4,
  "registeredMembers": 4,
  "activeMembers": 3,
  "inactiveMembers": 1,
  "baptisms": 1,
  "transfersIn": 1,
  "transfersOut": 1,
  "attendanceSessions": 2,
  "attendanceTotal": 46
}
```

These are illustrative values, not a new fixture definition. Require
`activeMembers + inactiveMembers = registeredMembers`. With zero sessions,
attendance total must be zero. Average service attendance is total divided by
sessions (0 when no sessions), rounded to one decimal as in the demo. District
averages use summed totals / summed sessions, not averages of church averages.

## 7. Quarterly clerk reports — Required

| Method | Endpoint | Access / request / result |
| --- | --- | --- |
| GET | `/clerk-reports` | Local clerk: own drafts/history. District Clerk: only shared submissions. `churchId`, `quarter`, `status`. Pastor gets authorized submitted summary projection. |
| POST | `/clerk-reports` | Local Church Clerk; create draft `{churchId,quarter,figures,narrative}`. |
| GET | `/clerk-reports/{reportId}` | Local owner: editable draft/current report. District reader: last submitted snapshot and visible history only. |
| PATCH | `/clerk-reports/{reportId}` | Local Church Clerk; draft/correction edits `{figures,narrative,responseNote}`. |
| POST | `/clerk-reports/{reportId}/submit` | Local Church Clerk; freeze current saved fields as a new submission snapshot; optionally `{responseNote}` for correction response. |
| POST | `/clerk-reports/{reportId}/review` | District Clerk; `{outcome:"correction"|"received",note}`. |
| GET | `/clerk-reports/{reportId}/history` | Scoped reader; action, actor, UTC time, note and allowed submission revisions. Hide local draft edits from district readers. |
| GET | `/districts/{districtId}/clerk-inbox` | District Clerk; `quarter`, `churchId`, `status`; same shared report IDs, never a copied report. |
| GET | `/districts/{districtId}/clerk-compilation` | District Clerk; `quarter`; received snapshots, totals, average, per-congregation status and missing coverage. |

Exactly one report per `(churchId,quarter)`. Quarter and congregation are immutable
after creation. `narrative` is required for submission; a correction response is
required on resubmission. `note` is required for the correction outcome.

```text
Draft --submit--> Submitted
Submitted / Resubmitted --review(correction)--> Correction requested
Correction requested --save--> Correction requested (private edits)
Correction requested --submit--> Resubmitted
Submitted / Resubmitted --review(received)--> Received
```

Only `Draft` and `Correction requested` are editable. Received reports cannot be
silently reopened through PATCH. District readers continue to see the last
submitted figures/narrative while the local clerk edits a correction. Compilation
includes **Received only**. Other statuses and missing congregations appear as
coverage gaps, not as received zero reports. Compilation is a GET preview in the
current UI; there is no completed filing/export workflow.

## 8. Programmes and reusable department reporting — Required

| Method | Endpoint | Access / fields / filters |
| --- | --- | --- |
| GET | `/programmes` | Scoped dashboard readers; `districtId`, `churchId`, `departmentId`, `periodId`, `from`, `to`, `status`, `scope`, `search`. |
| POST | `/programmes` | Current programme writers: System Administrator, District Clerk, Local Church Clerk and scoped department leaders. |
| GET | `/programmes/{programmeId}` | Scoped detail, including authorized report reference and reported attendance if available. |
| PATCH | `/programmes/{programmeId}` | Scoped programme writer; title/date/description/expected attendance/status. |
| GET | `/programme-reports` | Scoped local reports or district shared report inbox; `churchId`, `departmentId`, `periodId`, `status`, `scope`, `search`. |
| POST | `/programme-reports` | Local Church Clerk or Local Department Leader; District Department Leader for district-wide programmes only; create draft. |
| GET | `/programme-reports/{reportId}` | Scoped report detail and review feedback; do not expose another local writer's draft to district inbox readers. |
| PATCH | `/programme-reports/{reportId}` | Originating scoped writer; `Draft` or `Returned` reports only. |
| POST | `/programme-reports/{reportId}/submit` | Originating scoped writer; validate programme completion and required report fields. |
| POST | `/programme-reports/{reportId}/review` | Authorized generic reviewers: System Administrator, District Pastor, District Clerk, or selected District Department Leader; `{outcome:"approve"|"return",note}`. District-wide reports: Pastor or System Administrator only. |
| GET | `/programme-reports/{reportId}/history` | Scoped shared history; preserve correction/review notes. |
| GET | `/departments/{departmentId}/overview` | Selected department; `churchId`, `periodId`; local or district programme/report/status totals. |
| GET | `/departments/{departmentId}/report-inbox` | District Department Leader for that department; `churchId`, `periodId`, `status`; exclude local drafts and district-authored reports. |
| GET | `/departments/{departmentId}/attendance-summary` | Scoped department readers; `churchId`, `periodId`; report-derived visits, programme counts and congregation coverage. |

Programme fields: `scope`, `districtId`, `churchId`, `departmentId`, `title`,
`date`, `status` (`Planned`/`Completed`), `description`, `expectedAttendance`.
A programme with an attached report must keep its congregation and department.
District Department Leader programme management is for district-wide programmes
in the selected department; local leaders manage their own congregation's events.

Programme-report fields: `programmeId`, `month`, `attendance`, `summary`,
`outcomes`, `challenges`, `nextSteps`. Derive `churchId`, `departmentId` and scope
from the programme. `month` corresponds to the report's `periodId` filter.
One report per programme. Require a `Completed` programme and nonempty summary,
outcomes and next steps to submit. Challenges are optional. Keep the original
programme when editing a report.

```text
Draft --submit--> Submitted
Submitted --review(return, required note)--> Returned
Returned --save--> Returned
Returned --submit--> Submitted
Submitted --review(approve)--> Approved
```

This family deliberately uses `Returned`/`Approved`; it does not use clerk or
treasury `Correction requested`/`Received`. A programme-report resubmission returns
to **Submitted**, not `Resubmitted`. History distinguishes the repeated submissions.
Do not normalize these three report-family status vocabularies into one status.

Submitting a local AY report must make the **same report ID** appear in the
District AY inbox. Selecting District Sabbath School must query that department's
records instead, without moving/relabeling the AY report. Department attendance
comes from programme reports, not clerk service-attendance records. Show missing
congregations as not reported; do not add expected attendance to actual visits.

## 9. Treasury and legacy finance — Required

| Method | Endpoint | Access / fields / filters |
| --- | --- | --- |
| GET | `/treasury/entries` | Local Church Treasurer, own congregation; `churchId`, `periodId`, `kind`, `category`, `from`, `to`. Includes local giver labels only. |
| POST | `/treasury/entries` | Local Church Treasurer; entry fields below. Append a receipt or expense; no payment is executed. |
| GET | `/treasury/documents` | Local Church Treasurer; `churchId`, `periodId`, `category`, `status`; existing supporting-document reference list. |
| GET | `/treasury/figures` | Local Church Treasurer; `churchId`, `periodId`; live ledger-derived totals for local overview/report draft. |
| GET | `/treasury/reports` | Local owner: own reports; District Treasury: shared submissions; `churchId`, `periodId`, `status`. Pastor receives summary projection. |
| POST | `/treasury/reports` | Local Church Treasurer; draft `{churchId,periodId,summary}`; server computes figures. |
| GET | `/treasury/reports/{reportId}` | Scoped detail; district views use submitted snapshot and omit individual giving. |
| PATCH | `/treasury/reports/{reportId}` | Local Church Treasurer; `{summary,responseNote}` in editable statuses; server refreshes draft totals. |
| POST | `/treasury/reports/{reportId}/submit` | Local Church Treasurer; snapshot current ledger-derived figures and summary. |
| POST | `/treasury/reports/{reportId}/review` | District Treasury Officer; `{outcome:"correction"|"received",note}`. |
| GET | `/treasury/reports/{reportId}/history` | Scoped reader; shared submission/review history; exclude private draft corrections from district projection. |
| GET | `/districts/{districtId}/treasury-inbox` | District Treasury Officer; `churchId`, `periodId`, `status`; exclude drafts. |
| GET | `/districts/{districtId}/treasury-summaries` | District Treasury Officer; `churchId`, `periodId`; per-congregation submitted snapshots/status/coverage. |
| GET | `/districts/{districtId}/treasury-consolidation` | District Treasury Officer; `periodId`; shared snapshot totals and congregation inclusion list. |
| GET | `/finance/entries` | System Administrator's existing generic finance screen; `churchId`, `periodId`, `kind`, `search`. |
| POST | `/finance/entries` | System Administrator; legacy generic ledger entry. |
| GET | `/finance/summary` | Same authorized generic-finance reader; `churchId`, `periodId`; income/expense/balance. |

Treasury entry fields: `churchId`, `kind` (`Receipt`/`Expense`), `category`,
`amount`, `currency`, `date`, `reference`, `giver`, `note`. Require a positive
amount, category and valid date in the selected monthly period. Receipt requires
a giver or anonymous label; Expense has no giver. Do not return giver labels in
district/pastor responses or public APIs.

Supporting-document reference fields: `churchId`, `periodId`, `title`, `date`,
`category`, `reference`, `status`, `amount`, `note`. The current UI only reads these
fictional references; it does not upload or manage actual attachments.

Treasury figures: `receipts`, `expenses`, `balance`, `receiptCount`, `expenseCount`,
`supportingDocuments`; `balance = receipts - expenses`. Report fields include
`summary`, `responseNote`, `correctionNote`, `submissionCount`, `history` and the
server-owned `submittedSnapshot`. Exactly one report per `(churchId,periodId)`.

Treasury uses the **same transition pattern as quarterly clerk reports**, but a
separate resource and monthly period. Require summary even when saving a draft,
correction note when returning, and response note on correction resubmission.
Only `Draft` and `Correction requested` are editable. District readers see the
last submitted snapshot while local correction edits remain private.

Treasury consolidation includes **all non-draft shared snapshots**:
`Submitted`, `Correction requested`, `Resubmitted`, `Received`. This differs from
clerk compilation, which includes Received only. Additional ledger entries do not
retroactively change a submitted report. Return inclusion rules and coverage with
the totals, and use those same totals in district summaries and consolidation.

The generic `finance` demo collection is separate from `treasuryEntries`.
Its fields are `churchId`, `kind` (`Income`/`Expense`), `category`, `amount`,
`date`, `note`. Do not silently combine both collections and double-count money.
Converging them onto one production ledger requires an explicit migration and
frontend adapter; none of these endpoints initiate real giving or payments.

## 10. Existing WCM and content permissions — Required

WCM and public reads must share one content source. Existing save operations make
content visible in the same browser immediately; there is no saved editorial-draft,
review or approval pipeline. A backend implementation must clearly communicate
whether a save becomes publicly visible; do not relabel direct-save actions as
"submit for approval" without implementing the separate workflow.

| Method | Endpoint | Access / request / result |
| --- | --- | --- |
| GET | `/me/content-assignments` | Current officer's content grants and effective WCM read/write capabilities. |
| GET | `/officers/{officerId}/content-assignments` | System Administrator; additional grants shown on officer detail. |
| GET | `/wcm/sections` | WCM-authorized reader; 14 built-in section IDs, labels, public paths, notes and editor schema/default metadata. |
| GET | `/wcm/sections/{sectionId}` | WCM-authorized reader; saved editor value, revision and schema. |
| PUT | `/wcm/sections/{sectionId}` | System Administrator or designated district editor; replace that section's validated object. |
| GET | `/wcm/pages` | WCM-authorized reader; custom pages, canonical paths and navbar/footer placements. |
| POST | `/wcm/pages` | WCM writer; create custom page and placements atomically. |
| GET | `/wcm/pages/{pageId}` | WCM-authorized reader; page object and placements for existing editor. |
| PUT | `/wcm/pages/{pageId}` | WCM writer; replace page fields/placements atomically, including path/menu changes. |
| DELETE | `/wcm/pages/{pageId}` | WCM writer; delete custom page and remove its menu placements atomically. Preserve/promote unrelated submenu children. |
| GET | `/wcm/media` | WCM-authorized reader; catalog of existing image choices used by embedded image pickers. No standalone Media Library screen is implied. |

`local-contributor` can read WCM but cannot call writes or create pages. The
designated `district-editor` can use existing writes. These are officer content
grants, not operational roles. The current demo seeds them; granting/revoking
content permissions through an administrative UI is a future extension.

Built-in sections reuse the schema in `src/content/defaults.js`, including
`homeDefaults` and `navigationDefaults`. Unknown section IDs are rejected.
`customPages` is not writable through the built-in section endpoint. Restore
defaults currently changes the local form, followed by the normal save operation;
it does not need a special destructive reset API.

Custom page request shape:

```json
{
  "page": {
    "title": "Our story",
    "path": "/our-story",
    "intro": "Introduction",
    "image": "/images/1.jpg",
    "imageAlt": "Church community",
    "sections": [
      {
        "title": "Our mission",
        "description": "Page content",
        "image": "",
        "imageAlt": "",
        "linkLabel": "Contact us",
        "linkUrl": "/contact"
      }
    ]
  },
  "placements": {
    "navbar": true,
    "footer": false,
    "footerColumn": 0,
    "label": "Our story"
  }
}
```

Use canonical lowercase hyphenated paths, including valid nested paths. Enforce
uniqueness and the reserved frontend paths/prefixes from `src/content/pageSchema.js`.
Server-owned page ID and revision are returned separately. Renaming updates navbar
and footer references in one transaction; the demo does not retain a redirect from
the old path. Retaining redirects would be an explicit extension.

Validate image/link URL schemes and nested content objects server-side. Preserve
array ordering, menu nesting and schema types. Return a validation error rather
than silently discarding supplied unsupported fields. Public content endpoints
must return only visitor-visible fields, not editor permissions or private metadata.

## 11. Extensions and missing screens

These are **not implemented routes or current UI capabilities**. They document
future endpoints for unfinished website features and possible production expansion.
They must not appear as completed sidebar destinations before corresponding
screens and authorization rules exist.

| Proposed endpoints (relative to `/api/v1`) | Future feature / dependency |
| --- | --- |
| `POST /auth/password-reset-requests`, `POST /auth/password-resets`, `POST /auth/change-password` | Credential recovery/change if local passwords are chosen. Use generic recovery responses and expiring one-use tokens. |
| `POST /officers/{officerId}/invitations`, `POST /auth/activate` | Provisioning/activation after an identity system and invitation delivery are selected. Creating an officer profile alone must not imply an email was sent. |
| `POST /officers/{officerId}/content-assignments`, `POST /content-assignments/{grantId}/revoke` | System Administrator grant management; officer/scope/permission validation and audit required. No new officer roles. |
| `POST /departments`, `PATCH /departments/{departmentId}` | Department maintenance beyond the current read-only directory/detail views. |
| `POST /reporting-periods`, `PATCH /reporting-periods/{periodId}` | Period administration/closing policy; current UI only selects periods. Define whether closed periods reject writes. |
| `POST /membership-transfers`, `PATCH /membership-transfers/{transferId}` | Transfer-record maintenance; current transfer screens are read-only and have no approval semantics. |
| `POST /treasury/documents`, `PATCH /treasury/documents/{documentId}`, `DELETE /treasury/documents/{documentId}`, `GET /treasury/documents/{documentId}/download` | Real supporting-document management/download; private storage, access checks, retention and upload validation required. |
| `POST /wcm/media`, `PATCH /wcm/media/{assetId}`, `DELETE /wcm/media/{assetId}` | Real asset upload/library management; multipart upload, image metadata and in-use checks. Embedded image pickers currently use existing URLs. |
| `GET /public/news`, `GET /public/news/{slug}`, `GET /wcm/news`, `POST /wcm/news`, `GET /wcm/news/{articleId}`, `PATCH /wcm/news/{articleId}`, `DELETE /wcm/news/{articleId}` | Structured news/articles; no current News screen. A custom page is not automatically a news article. |
| `GET /wcm/drafts`, `POST /wcm/drafts`, `GET /wcm/drafts/{draftId}`, `PATCH /wcm/drafts/{draftId}`, `POST /wcm/drafts/{draftId}/submit` | Persisted contributor drafts; separate from immediate-save content and unsaved form state. |
| `GET /wcm/reviews`, `GET /wcm/reviews/{reviewId}`, `POST /wcm/reviews/{reviewId}/decision` | Editorial review/correction/approval; content-review capability and transition model need definition. Operational report approval must not grant editorial approval. |
| `GET /wcm/publications`, `POST /wcm/publications`, `POST /wcm/publications/{publicationId}/withdraw` | Published Content inventory and controlled publishing/withdrawal; requires content versioning and publication policy. No current Published Content screen. |
| `POST /public/newsletter-subscriptions`, `POST /public/newsletter-confirmations`, `POST /public/newsletter-unsubscriptions` | Wire the currently nonfunctional newsletter signup. Consent, confirmation and one-use unsubscribe token; never expose subscriber lists publicly. |
| `POST /public/contact-messages`, `GET /contact-messages`, `GET /contact-messages/{messageId}`, `PATCH /contact-messages/{messageId}` | Optional enquiry form and authorized inbox; current Contact page displays information/links only. |
| `POST /public/donations`, `GET /public/donations/{publicReference}`, `POST /payments/webhooks/{provider}` | Online giving, currently a placeholder. Select provider, purpose/currency/amount schema, signed callback verification and idempotent settlement. Status lookup requires an unguessable reference/access token and redacted data. Browser success redirects are not payment proof. |
| `GET /clerk-reports/{reportId}/export`, `GET /treasury/reports/{reportId}/export`, `GET /districts/{districtId}/clerk-compilation/export`, `GET /districts/{districtId}/treasury-consolidation/export` | Optional PDF/CSV downloads. Reuse the same snapshot selection, scope and coverage as on-screen summaries. No completed export/filing flow exists. |
| `GET /health`, `GET /ready` | Backend operational health/readiness when services are introduced; no private configuration in responses. |

No production endpoint should expose arbitrary demo role switching, fixture seeding
or demo reset. If a remote sandbox is introduced, isolate its data and credentials
from production. Do not automatically upload browser-local demo records as real data.

## 12. Frontend route-to-API map

These are existing **browser page routes**, not backend HTTP resources. Serve the
SPA shell for direct navigation/refresh while routing `/api/v1/*` to the backend.
Keep public page paths, dashboard paths and static assets separate from API routing.

### Public pages

| Browser route | Content/API source |
| --- | --- |
| `/` | Public site/navigation, `home`, daily verse when enabled; Home hero remains existing frontend content. |
| `/about` | Public `about` section. |
| `/departments` | Public `departments` section. |
| `/departments/:department/*` | Public ministry section for configured youth/women/men/children/music pages; retain existing frontend fallback behavior for other slugs. |
| `/events` | Public `events` section, combined announcements/events cards. |
| `/sermons` | Public `sermons` section. |
| `/gallery` | Public `gallery` section. |
| `/contact` | Public `contact` section; no existing message-submit action. |
| `/donate` | Static giving placeholder; donation APIs are extensions. |
| Other custom paths, including nested paths | `/public/pages/resolve?path=...`; unknown path returns the existing Not Found view. |

### Dashboard pages

All paths below have the `/cdsdac` prefix, including those abbreviated in a cell.
The same path may render a role-specific read model; it does not imply permission
for every role to access every underlying resource.

| Browser route(s) | Backend resource/read model |
| --- | --- |
| `/cdsdac`, `/cdsdac/` | Demo entry today; production auth/session, own assignments and capabilities. |
| `/cdsdac/dashboard` | Role-scoped dashboard overview; Pastor adds reporting-status, calendar and activity projections. |
| `/cdsdac/churches`, `/cdsdac/churches/:id` | Congregation directory/detail; Pastor uses congregation summaries. |
| `/cdsdac/members`, `/cdsdac/members/:id` | Scoped members list/detail/create/edit. |
| `/cdsdac/baptisms` | Baptism records and creation. |
| `/cdsdac/transfers`, `/cdsdac/transfer-tracker` | Local/district projections of the same read-only transfer records. |
| `/cdsdac/attendance` | Local service-attendance records and quarter figures. |
| `/cdsdac/clerk-reports`, `/cdsdac/clerk-reports/:id` | Local quarterly reports, draft save, submission and correction response. `new` is a frontend creation mode, not an actual report ID. |
| `/cdsdac/clerk-inbox`, `/cdsdac/clerk-inbox/:id` | District clerk inbox, submitted snapshot detail and review action. |
| `/cdsdac/membership-statistics` | Live district membership aggregates. |
| `/cdsdac/district-reports` | Received-only clerk compilation preview. |
| `/cdsdac/treasury-receipts`, `/cdsdac/treasury-expenses` | Local treasury entries filtered by Receipt/Expense; create entry. |
| `/cdsdac/treasury-documents` | Local supporting-document references. |
| `/cdsdac/treasury-reports`, `/cdsdac/treasury-reports/:id` | Local monthly reports; `new` is creation mode, not an ID. |
| `/cdsdac/treasury-summaries` | Shared treasury snapshots per congregation. |
| `/cdsdac/treasury-inbox`, `/cdsdac/treasury-inbox/:id` | District treasury inbox, snapshot detail and review. |
| `/cdsdac/consolidated-reports` | Non-draft treasury consolidation preview. |
| `/cdsdac/programmes`, `/cdsdac/events` | Shared programmes; operational aliases, not public website events. Pastor receives calendar view. |
| `/cdsdac/district-calendar` | Shared programme calendar projection. |
| `/cdsdac/department-attendance` | Selected department's report-derived attendance summary. |
| `/cdsdac/department-district-reports` | Programme reports with district scope for the assigned department. |
| `/cdsdac/reports` | Generic/local department programme reports; district department inbox; Pastor combined report summaries. `?report=ID` opens shared report details; `?church=ID` narrows congregation. |
| `/cdsdac/finance` | Separate generic demo finance ledger and totals. |
| `/cdsdac/ministries`, `/cdsdac/departments`, `/cdsdac/departments/:id` | Department directory/detail and scoped programme/report activity. |
| `/cdsdac/officers`, `/cdsdac/officers/:id`, `/cdsdac/users`, `/cdsdac/users/:id` | Same officer/account model, role/content assignments. No duplicate account database for aliases. |
| `/cdsdac/assignments` | Independent officer role assignments. |
| `/cdsdac/audit` | Immutable audit-event list/detail data, including `?entity=ID` filter. |
| `/cdsdac/settings` | Administrator settings. |
| `/cdsdac/periods` | Reporting periods/quarters and active context selection. |
| `/cdsdac/profile` | Own profile, operational assignments and content capabilities. |
| `/cdsdac/notifications` | Own scoped notifications and read actions. |
| `/cdsdac/wcm` | Existing redirect to `/cdsdac/wcm/home`. |
| `/cdsdac/wcm/:page` | Existing built-in editor; `:page` is one of the 14 section IDs, not any arbitrary page. |
| `/cdsdac/wcm/pages` | Existing custom-page list with placements and public View links. |
| `/cdsdac/wcm/pages/new` | Existing custom-page creation form; no resource ID named `new`. Contributor preview cannot create. |
| `/cdsdac/wcm/pages/:id` | Existing custom-page editor. |
| Unmatched dashboard paths | Existing Not Found view; not a fallback to public API data. |

Shared navbar/footer content is read on all public pages. Dashboard filters such as
`church`/`department` in browser URLs map to `churchId`/`departmentId` API parameters;
they never establish authorization. Browser aliases should share API resources.

## 13. Integration examples

The IDs below identify seeded demo records for development, not real production
resources. Add authentication, the owned assignment selector, revision preconditions
and idempotency keys described above when calling a backend implementation.

### Local clerk correction/resubmission

```text
GET   /api/v1/clerk-reports?churchId=cedar&quarter=2026-Q4
PATCH /api/v1/clerk-reports/clerk-cedar-2026-q4
      {figures: {...}, narrative: "Quarterly summary"}
POST  /api/v1/clerk-reports/clerk-cedar-2026-q4/submit

# Same report, now under an owned District Clerk assignment:
POST  /api/v1/clerk-reports/clerk-cedar-2026-q4/review
      {outcome: "correction", note: "Please verify the attendance count."}

# Local clerk revises the draft; district still sees the old snapshot:
PATCH /api/v1/clerk-reports/clerk-cedar-2026-q4
      {figures: {...}, narrative: "Corrected summary", responseNote: "Count checked."}
POST  /api/v1/clerk-reports/clerk-cedar-2026-q4/submit
# Response status: Resubmitted; same report ID, new submission revision.
```

### Local AY report and assignment-specific district inbox

```text
POST /api/v1/programme-reports/r1/submit
# Local Department Leader, Cedar Grove, AY; r1 belongs to completed programme p1.

GET /api/v1/departments/ay/report-inbox?periodId=2026-12
# Authorized District AY assignment: includes the submitted r1.

GET /api/v1/departments/sabbath-school/report-inbox?periodId=2026-12
# Authorized District Sabbath School assignment: includes its submitted r4,
# excludes AY r1. Switching assignment changes scope, not record ownership.
```

### Existing WCM through an additional content assignment

```text
GET /api/v1/me/content-assignments
GET /api/v1/wcm/sections
GET /api/v1/wcm/pages
GET /api/v1/wcm/sections/events

# Designated district editor (or System Administrator), with If-Match:
PUT /api/v1/wcm/sections/events
    {title: "Events & Announcements", intro: "...", image: "", imageAlt: "", sections: [...]}

GET /api/v1/public/content/events
# Public reader receives the newly saved visitor-visible content.
# Local contributor receives 403 on PUT; reads remain available.
```

## 14. Implementation handoff and acceptance checks

1. Implement authentication and assignment/content-grant enforcement before
   replacing client-side role previews with real operational data.
2. Replace `demoStore` mutations and read projections through a dashboard API
   adapter. Keep the three report resources and their distinct transition rules.
3. Replace `contentStore` persistence through a WCM adapter while preserving
   validation, menu placement transactions, media selection and unsaved-form behavior.
4. Verify list/detail/summary/history permissions for all eight roles, including
   direct out-of-scope ID requests and accounts with multiple assignments.
5. Verify clerk submit -> correction -> resubmit uses one report ID and hides
   local correction edits until submitted; compilation counts Received only.
6. Verify treasury live ledger, submitted snapshots, district summaries and
   consolidation agree under the documented inclusion rules without giver leakage.
7. Verify local AY submission appears in District AY, and Sabbath School assignment
   selection returns only its authorized department records.
8. Verify designated WCM editor writes update public reads, contributor writes are
   rejected, custom-page rename/delete updates menus atomically, and legacy WCM
   URLs plus public deep links still load.
9. Verify concurrency conflicts, duplicate submissions, invalid periods, missing
   reports, storage/dependency failures and retries produce truthful responses.
10. Leave incomplete editorial/payment/upload features out of the completed
    navigation until their APIs, screens and policies are implemented together.

Source references: `src/dashboard/DashboardApp.jsx`, `src/website/routes/AppRoutes.jsx`,
`src/dashboard/demo/{roleConfig,demoData,demoStore,adminModel,clerkModel,treasuryModel,pastorModel,contentAssignments}.js`,
`src/content/{defaults,homeDefaults,navigationDefaults,contentStore,pageSchema}.js`,
`src/website/api/verseApi.js`, and the current dashboard/public page components.
This file documents the contract; it does not add backend handlers or change
existing frontend behavior.
