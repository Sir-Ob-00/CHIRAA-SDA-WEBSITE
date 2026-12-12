# WCM endpoints and publication

All paths below are relative to `/api/v1`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/wcm/sections` | Authenticated editor navigation with public page paths |
| GET | `/wcm/sections/:sectionId` | Read saved editor content and revision |
| PUT | `/wcm/sections/:sectionId` | Authorized publication of a section |
| GET/POST | `/wcm/pages` | List/create custom pages |
| PUT/DELETE | `/wcm/pages/:pageId` | Update/delete custom pages |
| GET | `/public/website-content` | Published sections and custom pages for the website |
| GET | `/public/content/:sectionId` | One published section; missing rows return 404 Content Unavailable |
| GET | `/public/pages` | Published custom pages |
| GET | `/public/pages/resolve?path=/example` | Resolve a published custom page |

Section IDs come from the frontend WCM schema. Music remains a legacy ID;
Sabbath School/Personal Ministries uses `sabbath-school`. Donate uses `donate`.

Writes require a system administrator or active district-editor grant. Updates
honor `If-Match: "rev-N"` and return an ETag and revision. Content is written in
a transaction with media references. Uploaded images use validated `asset:UUID`
references in the editor; public delivery resolves published references.
Content URLs and nesting are validated before writing.

An unpublished section is not automatically populated in the database. WCM
loads editable defaults for missing fields; Save changes publishes them.
Public components show Content Unavailable for missing page/section data.
Reload retries `/public/website-content`; failed retries preserve any previously
loaded content. The website does not display raw server errors to visitors.

## Verification

`npm test` includes `test/wcm-endpoints.test.js`, which runs real Express HTTP
requests through authentication, authorization, validation, revisions and public
retrieval using an isolated in-memory database adapter. It does not alter the
configured database. Other tests cover media references and default completion.

Frontend `test:content` verifies schema persistence and uploaded asset references.
`test:public-pages` verifies managed content rendering plus missing-content,
failed reload and successful reload recovery.

Live read-only verification confirmed the configured database and public content
endpoints respond. At verification, Sabbath School and Donate had no saved rows
and correctly returned 404. No production content was changed by the checks.
