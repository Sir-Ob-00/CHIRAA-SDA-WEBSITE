# Chiraa District SDA

One React and Vite application for the public website and church dashboard.

See the [color palette and typography reference](DESIGN-SYSTEM.md) for theme
colors, font families, loaded weights, and usage examples.

## Development

Run these commands from `CHIRAA-SDA-WEBSITE`:

```sh
pnpm install
pnpm dev
```

On PowerShell with script execution disabled, use `pnpm.cmd` instead of `pnpm`.

- Website: http://localhost:5173/
- Dashboard demo login: http://localhost:5173/cdsdac
- Dashboard: `/cdsdac/dashboard`
- Management pages: `/cdsdac/members`, `/cdsdac/events`, `/cdsdac/finance`,
  `/cdsdac/ministries`, `/cdsdac/reports`

The dashboard retains its demo behavior. Login does not authenticate against a backend.

## Dashboard role previews

The eight **Demo role** choices are System Administrator, District Pastor,
District Clerk, Local Church Clerk, District Treasury Officer, Local Church
Treasurer, District Department Leader and Local Department Leader.

One persistent `DashboardLayout` owns the responsive sidebar, page header,
active assignment, reporting-period selector and content outlet. Navigation is
grouped into **System Administration**, **District Operations**, **Local Church
Operations** and **Website**, showing the groups relevant to each role. The
System Administrator menu retains every completed WCM link. Existing `/cdsdac`
and WCM URLs are preserved, including the `/events` programme alias.

The active role, sample congregation, department and reporting period are stored
in the operational demo store. Refreshing a deep URL retains that context;
out-of-scope operational links explain the selected preview rather than changing
the assignment. Legacy three-role demo data migrates without clearing WCM content.

- Shared fictional fixtures: `src/dashboard/demo/demoData.js`.
- Role definitions and capabilities: `src/dashboard/demo/roleConfig.js`.
- Grouped navigation and page titles: `src/dashboard/demo/navigation.js`.
- Profile and notification screens: `/cdsdac/profile`, `/cdsdac/notifications`.
- Sample officers and reporting periods: `/cdsdac/officers`, `/cdsdac/periods`.

Fixtures include three fictional congregations, AY and Sabbath School, sample
officers, programmes, reports and monthly periods. District department leaders
see their department across congregations; local leaders see it in one sample
congregation. Clerical and treasury previews use their relevant operational views.
Profile edits, notification read states, role selection, programme planning,
report submission/review and sample financial entries are all browser-local
simulations. Menu visibility is not production authorization.

Run `pnpm test:demo` for scopes, fixtures, migration and reporting workflows.
Run `pnpm test:dashboard` for DOM interaction checks covering eight-role menus,
the persistent layout, refresh context, mobile drawer and WCM navigation.

### System Administrator demo

Choose **System Administrator** in **Demo role**. Its menu contains Overview,
Congregations, Departments, User Accounts, Role Assignments, Audit Log and
Settings. Existing operational and WCM links remain available.

- `/cdsdac/dashboard`: shared directory totals and recent sample audit activity.
- `/cdsdac/churches` and `/cdsdac/churches/:id`: add, inspect or edit a fictional
  congregation. Changes appear in the shared selectors and related records.
- `/cdsdac/departments` and `/cdsdac/departments/:id`: department directory and
  current district/local officer assignments.
- `/cdsdac/users` and `/cdsdac/officers`: sample account and officer directories.
- `/cdsdac/officers/:id`: account details and independent scoped role assignments.
- `/cdsdac/assignments`: active and revoked role assignments.
- `/cdsdac/audit`: recorded sample changes, with actor, time and before/after values.
- `/cdsdac/settings`: browser-local district label, sample support address and reminders.

The seeded **Sample Ama Mensah** officer has two assignments: **Local Church
Clerk** at Cedar Grove SDA and **District AY Leader**. Open that officer from
User Accounts to inspect both. **Assign additional role** shows only the scope
fields required by the selected role. Revoke one role with a reason to retain
the other and preserve the revoked assignment’s history. **Preview this
assignment** selects that fictional officer and scope in the existing demo shell.

Officers and assignments are separate records. Creating a sample account creates
no real login, credential, invitation or email. Suspending it retains its role
history, while disabling assignment previews for that sample account. Congregation,
account, assignment and settings mutations save their audit entry in the same
browser-local transaction. WCM storage is separate. Existing version 1/2 demo
records migrate to version 3 without clearing operational records or WCM content.

Run `pnpm test:admin` for administrator state and DOM interaction checks, including
multi-role assignment, scope validation, independent revocation, audit entries,
congregation edits, account changes, migrations and persistence failures.

### Local and district clerk demos

**Local Church Clerk** has Overview, Members, Baptisms, Membership Transfers,
Attendance and Clerk Reports. The congregation selector scopes every local list
and detail route. Members have fictional detail records and an add/edit form;
baptisms and service attendance can be recorded locally. Transfer history has
incoming/outgoing filters and illustrative statuses, with no approval actions.

**District Clerk** has Overview, Membership Statistics, Report Inbox, District
Reports and a read-only Transfer Tracker. District views use congregation-level
figures and omit individual membership records. The shared header uses a
**Reporting quarter** selector for both clerk roles.

To try the end-to-end scenario:

1. Choose Local Church Clerk, Cedar Grove SDA and Q4 2026.
2. Open Clerk Reports and the current quarterly draft. Optionally refresh its
   figures from local records, then select **Submit quarterly report**.
3. Select **Preview District Clerk**. In the same report, write a correction note
   and select **Request correction**.
4. Select **Preview Local Church Clerk**, read the note, edit the figures/summary,
   provide a response and select **Resubmit quarterly report**.
5. Return to District Clerk to see the resubmission and shared history. Optionally
   mark the report received, then open District Reports and preview compilation.

Clerk routes include `/cdsdac/members/:id`, `/baptisms`, `/transfers`, `/attendance`,
`/clerk-reports`, `/clerk-reports/:id`, `/membership-statistics`, `/clerk-inbox`,
`/clerk-inbox/:id`, `/district-reports` and `/transfer-tracker` under `/cdsdac`.
These reports are separate from the existing programme-report demo at `/reports`.

Drafts, submissions, correction notes and responses share the same browser-local
state across role switches and refreshes. District screens show the last submitted
snapshot; local draft corrections remain private in the role preview until
resubmission. Compiled previews sum only received snapshots and show congregation
coverage. Attendance averages use summed attendance divided by summed recorded
services, rather than averaging congregation averages. Nothing is filed or sent.

### Local and district treasury demos

**Local Church Treasurer** has Overview, Receipts and Giving, Expenses,
Supporting Documents and Treasury Reports. Its lists follow the shared monthly
**Reporting period** selector. Individual sample giver entries stay in the local
view; document rows are fictional references rather than uploaded files.

**District Treasury Officer** has Overview, Congregation Summaries, Report Inbox
and Consolidated Reports. District totals use submitted report snapshots by
congregation and selected month, without showing individual giving. Draft reports
are excluded; submitted, correction-requested, resubmitted and received snapshots
are included consistently in the summary and consolidated preview.

Choose Local Church Treasurer and Cedar Grove SDA, open the December 2026
Treasury Report draft and submit it. **Preview District Treasury Officer** to see
the same report in the inbox and congregation totals. District review notes,
local responses and resubmissions remain shared when switching roles. All
amounts are fictional Ghana cedis; no payment or filing occurs.

Run `pnpm test:treasury` for period calculations, local-only giving details,
shared report review/resubmission, consolidated totals, persistence migration
and dashboard interaction checks.

Registered membership is counted from the fictional register and registration
dates, not inferred from baptism or transfer events. Transfer record labels
Recorded, In progress, Completed and Withdrawn imply no approval procedure or
automatic membership movement. Live register statistics and saved report figures
are explicitly distinguished. Versions 1–3 of demo storage migrate to version 4,
preserving existing operational/admin records and separate WCM storage.

Run `pnpm test:clerk` for state and DOM checks covering scoped records/forms,
the complete role-switch correction scenario, private drafts, compilation,
transfer read-only behaviour, refresh persistence and storage failures.

## Website content management

Open **WCM** in the dashboard sidebar, or go to `/cdsdac/wcm/home`.
There are editors for Home, About, Departments, the five ministry pages, Events,
Sermons, Gallery, Contact, Navbar and Footer. Home includes every section below
the hero; the hero is intentionally outside the editor.

Edit text, select existing images or paste image URLs, and update links. Content
cards, galleries, navigation links, submenus and footer columns can be added,
removed or reordered where available. **Save changes** applies that editor’s
content; **View website** opens the public page in another tab. Restore defaults
loads the original content into the form and requires saving to apply it.

This is a browser-local demo: changes persist in `localStorage` and update other
tabs on the same origin. They are not published to other visitors, devices or
domains. Private browsing or clearing site data removes saved content. The
unfinished pages start with demo content. Media uploads, newsletter delivery,
authentication and shared publishing still need a backend.

The defaults live in `src/content/`; the store and `useWebsiteContent` hook provide
one place to connect a future API. Run `pnpm test:content` for persistence,
content-shape, nested navigation and URL-validation checks.

### Shared Website navigation and content assignments

The shared sidebar's **Website** section links to completed WCM screens.
The original `/cdsdac/wcm` redirect, `/cdsdac/wcm/home`, all 14 section editors,
and `/cdsdac/wcm/pages`, `/new` and `/:id` entry points are retained.

| Proposed sitemap item | Existing destination / handoff gap |
| --- | --- |
| Site Pages | `/cdsdac/wcm/pages` for custom pages; expand WCM for Home, About, ministry pages, Sermons, Contact, Navbar and Footer editors. |
| Announcements / Events | Combined existing Events & Announcements editor at `/cdsdac/wcm/events`; no separate announcement queue. |
| News | No news list or article editor exists. Custom pages can be created with the existing page builder, but are not a news workflow. |
| Media Library | No standalone asset-management page exists. Editors contain existing-image pickers and image URL inputs. Gallery links to `/cdsdac/wcm/gallery`; it is not a media library or upload manager. |
| Published Content | No publishing inventory exists. **Public website** opens `/`; editor **View website** links and custom page **View** links show browser-local saved content. |
| Drafts / review / approvals | No saved editorial drafts, submission queue, review or approval screens exist. Unsaved form changes are not editorial drafts. No links or replacement workflow were invented. |

Expand **Website content assignments** in Demo role controls to preview:

- **Local contributor - Cedar clerk**: Sample Ama Mensah's existing Local Church
  Clerk account has a local-contributor content assignment for Cedar Grove.
  WCM navigation and existing screens are read-only because the completed WCM
  saves directly to the browser-visible public site and has no draft-submission
  workflow. Page creation is unavailable in this preview.
- **District website editor - District clerk**: the existing District Clerk officer
  has a designated district-editor content assignment. All existing WCM editing,
  saving, custom-page management, media selection and unsaved-change behaviour
  is retained.

These are seeded officer permissions, not new officer roles: there are still
**eight roles**. Content assignments follow the active officer (including Ama's
other existing assignment), appear in Profile and officer details, and persist
with the demo state. A role alone does not grant content permission. Suspended
accounts, revoked content grants, or officers without an active role assignment
cannot use WCM. System Administrator retains its existing WCM access.
The role preview controls select the existing sample accounts; they do not
create or grant permissions. All of this remains a frontend demonstration,
not backend authentication or enforcement. State migration preserves existing
operational records and the separate WCM content store.

Run `pnpm test:website` for assignment, migration, navigation, route, read-only
preview, existing-editor save and public-rendering checks. The handoff gaps
above need separate implementation if editorial workflows are required.

### Add a page without code

1. Open **WCM → Add page**.
2. Enter a page title. Its URL is generated automatically, and you can change it.
3. Choose **Show in navbar**, **Show in footer**, both, or neither. Set the menu
   label and choose a footer column when applicable.
4. Add the introduction, images and content sections, then select **Create page**.

The page appears in **WCM → Custom pages** and in the WCM sidebar. Use **View**
to open it, or **Edit** to change its content, URL and menu placement. Existing
website, ministry and admin URLs cannot be overwritten. Changing a custom page’s
URL updates its navbar and footer links; the previous URL is not kept as a redirect.
Deleting a custom page also removes those links while preserving submenu children.
Custom pages use the same browser-local storage as the other WCM editors.

## Source structure

```text
src/
  components/            Shared components, including ChurchLogo
  config/                Shared church branding
  assets/                Bundled media
  dashboard/
    components/          Shared responsive layout, sidebar and UI
    demo/                Shared fictional fixtures, role scopes and demo state
    pages/               Dashboard, shared account screens and completed WCM
    DashboardApp.jsx     Dashboard routes
  website/
    components/          Public website layout
    pages/               All nine original public pages
    routes/              Public website routes
    api/                 Verse API helper
    context/
    data/
    WebsiteApp.jsx
  App.jsx                Shared route entry
  main.jsx               Single React root and browser router
  index.css              Shared Tailwind theme and scoped dashboard helpers
public/                  Shared images and church logos
```

Use `pnpm build` for the production build, `pnpm preview` to preview it, and
`pnpm lint` to check source code. Commit the root `pnpm-lock.yaml` when dependencies change.

Deploy the root project with `pnpm build` and output directory `dist`.
Hosting must rewrite application routes to `index.html`; the root `vercel.json`
provides this configuration for Vercel.


## Completed public pages

About, Departments and the five linked ministry pages, Events, Sermons, Gallery
and Contact use the existing server-backed WCM fields and image library. Editors
can change headings, descriptions, images and action links in the same WCM screens.
Events and Sermons have text search. Gallery supports caption search and a native
modal viewer with previous/next controls, arrow keys and Escape to close.
Sermon cards play direct audio/video URLs supplied through their WCM link field;
no unavailable recordings or unconfirmed dates are presented as playable events.
Contact validates a message locally and prepares a mailto link. It clearly states
that the visitor's email app must send it; there is no simulated message delivery.

Run `npm run test:public-pages` for route, WCM update and interaction checks.
For an existing database, run `npm run website:complete` from `backend/` to add
missing section defaults and replace only the exact untouched revision-1 About
and Events seed placeholders. Other saved WCM content is preserved. New seed
runs use these complete defaults as well. Full page copy lives in
`src/content/publicPageDefaults.js`; it uses the existing WCM schema.
