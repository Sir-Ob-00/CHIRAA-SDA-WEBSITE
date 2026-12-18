# FF03 membership implementation

Verification recorded 18 December 2026. Synthetic information only was used in document tests.

## 1. Existing functionality reviewed
Reviewed Express/PostgreSQL membership routes, cookie authentication, active role assignments, congregation scopes, dashboard counts, React workspace state, shared async controls, Cloudinary integration and existing member records. Existing detailed membership access remains restricted to system administrators and local church clerks. Public website and WCM routes remain separate.

## 2. Existing fields retained
Member ID, congregation, department, display name, email, Active/Inactive status, joined date, notes, revision and creation date remain. Existing notes also supply comments/observations; there is no duplicate comments database column. Existing records use Legacy registration state without guessing surname or given names.

## 3. New fields
Membership reference; surname, given names, maiden name, birthplace, birth date, gender, marital status, occupation, education, former affiliation, baptism date and minister, acceptance date, local acceptance date, local departure date and reason. Digital additions include telephone numbers, residential/postal/GPS addresses, nationality, hometown, membership category, household, emergency contact, draft/completion state, archival and actor metadata. Historical offices have office, place, optional congregation/reference and start/end dates. Office history is unlimited and never creates account permissions.

## 4–5. Database and migration
`backend/src/db/migrations/006_membership_ff03.sql` adds member columns and creates `member_office_history`, `membership_history`, `membership_import_jobs` and `membership_documents`, with indexes, constraints and scoped document relationships. The migration has been applied to the configured database. Read-only verification found no pending migrations and all 12 original members. Synthetic save verification used a transaction and rolled back all writes, including audit records.

## 6. New backend endpoints
All paths below are under `/api/v1/members` and require authenticated membership permission.

- `GET /forms/blank.pdf`, `POST /duplicates`, `GET /export.csv`.
- `GET|POST /imports`, `GET /imports/:id`.
- `POST /imports/:id/process`, `/manual`, `/review`, `/draft`, `/confirm`, `/cancel`.
- `GET /documents/:id`, `/documents/:id/metadata`, `/documents/:id/pages/:page.png`.
- `GET /:id/record.pdf`, `POST /:id/archive`, `POST /:id/restore`.
- `GET|POST /:id/offices`, `PATCH|DELETE /:id/offices/:officeId`.

## 7. Existing endpoints modified
Member list, create, detail and edit now use the FF03 service with validation, scoped duplicate checks, revisions, history and drafts. Dashboard/clerk membership totals exclude drafts and archived records. Import confirmation is transactional and an already completed import returns its existing result. Departure information alone does not execute an automatic transfer workflow.

## 8. Frontend implementation
`frontend/src/dashboard/membership/` contains the register, detailed record, editor, shared FF03 fields, duplicate review, upload, import history, review and protected document viewer. Dashboard routes and navigation include these pages. Forms handle null values, validation errors, async actions, drafts, unsaved-change prompts and explicit import confirmation. The review page offers source and extracted information together, with mobile tabs, zoom, rotation and page navigation. Duplicate candidates require an explicit choice; updating an existing member requires confirmation and its current revision.

## 9. PDF generation
`backend/src/membership/pdf.js` uses pdf-lib and an embedded font. The blank form has one A4 page, nine office rows and five comments writing lines. It has fillable text and selection fields. Completed PDFs flatten values; extra offices and overflowing comments use continuation pages. Print and download share the server-generated PDF. Synthetic blank and completed previews were visually inspected for alignment and clipping during implementation.

Generated examples are in `output/pdf/`: `FF03-Member-Record-Blank.pdf`, `FF03-Synthetic-Fillable.pdf`, and `FF03-Synthetic-Completed.pdf`.

## 10. Upload implementation
PDF/JPEG/PNG uploads have signature/content checks, configured byte/page limits, image pixel limits and active-PDF-content rejection. Originals are encrypted with AES-256-GCM before local or authenticated Cloudinary storage. Downloads and raster previews pass through permission-checked backend routes. Upload hashes prevent repeated imports of the same file in a congregation. PostgreSQL queue jobs survive process restarts and use leases and retries. Initial upload rotation is stored before a worker can claim the job.

## 11–12. OCR and handwriting
Extraction first reads fillable PDF fields, then positioned digital PDF text, then uses offline Tesseract English OCR by default. Sharp performs image preparation; PDF.js and native canvas rasterize scanned pages. Original, extracted and corrected information remain separate. Confidence and validation warnings prompt review; OCR does not register a member automatically.

Local OCR was run on synthetic PNG, JPEG and image-only PDF forms. It extracted the synthetic surname from all three and nine office rows from the first-page PNG. The scanned PDF merged a space in the given names. These are actual local OCR runs, not fake responses, and are not an accuracy benchmark.

Tesseract is primarily for printed text. Azure Document Intelligence layout recognition is an optional configured provider for handwriting-capable recognition. No genuine handwritten form or live Azure account was tested. Do not describe handwriting accuracy as verified. Manual source review remains available when extraction fails or OCR is disabled.

## 13. Security and permission controls
Existing role boundaries and congregation restrictions are enforced on records, originals, previews and imports. Historical offices never grant dashboard roles. Production encryption keys are required; no permanent public document links are returned. Audit logs record actions and metadata rather than raw extracted form contents. Member URL query strings are omitted from request logs. Optimistic revisions, duplicate warnings and import row locks protect edits and confirmation. Originals are preserved after extraction failures.

## 14. Dependencies
Installed: `pdf-lib`, `@pdf-lib/fontkit`, `pdfjs-dist`, `@napi-rs/canvas`, `sharp`, `tesseract.js`, `@tesseract.js-data/eng`. Versions are pinned by the backend lockfile. Bundled local English data avoids runtime model downloads.

## 15. Environment variables
See `backend/.env.example` for defaults.

| Variable | Purpose |
| --- | --- |
| MEMBER_DOCUMENT_STORAGE | `local` or authenticated `cloudinary` encrypted blobs |
| MEMBER_DOCUMENT_DIRECTORY | Private persistent local storage directory |
| MEMBER_DOCUMENT_ENCRYPTION_KEY | Base64-encoded 32-byte random key; required in production; securely back up |
| MEMBER_DOCUMENT_MAX_MB | Upload limit, default 20 |
| MEMBER_DOCUMENT_MAX_PAGES | PDF page limit, default 10 |
| MEMBER_WORKER_ENABLED | Start worker in web process; disable when using dedicated worker |
| MEMBER_WORKER_POLL_MS | Queue polling interval, default 3000 |
| MEMBER_OCR_PROVIDER | `local`, `manual`, or `azure` |
| MEMBER_OCR_LANG_PATH | Optional directory containing `eng.traineddata.gz` |
| MEMBER_PDF_FONT_PATH | Optional readable Unicode TrueType font |
| MEMBER_EXTERNAL_OCR_AUTHORIZED | Must explicitly be `true` to transmit forms to Azure |
| MEMBER_AZURE_ENDPOINT / MEMBER_AZURE_KEY | Azure portal Document Intelligence resource endpoint/key |
| MEMBER_CANCELLED_IMPORT_RETENTION_DAYS | Default 0 disables retention cleanup |

Cloudinary storage additionally uses the existing Cloudinary cloud name/API key/API secret from its console. Obtain Azure credentials from the organisation's own resource; store all secrets only in backend deployment configuration. Never put document encryption keys or OCR secrets in frontend environment variables.

## 16. Actual verification results
- Backend `npm.cmd test`: 21 tests passed, including new membership validation, access boundary, unlimited office history and invalid-content tests.
- Frontend `npm.cmd run lint` and `npm.cmd run build`: passed.
- Frontend dashboard API checks: 8 roles, 61 page views, pagination and server-issued IDs passed.
- `node src/scripts/verify-ff03-documents.js`: one-page blank A4, two-page synthetic completed record and fillable extraction round trip passed.
- Actual offline OCR: synthetic PNG, JPEG and image-only PDF executed; scanned given-name spacing error observed as described above.
- `node src/scripts/check-membership-upgrade.js`: no pending migrations; member count 12.
- `node src/scripts/verify-membership-live.js`: real PostgreSQL create, separate acceptance dates, 12 offices, partial update, soft removal and draft checks passed; rollback preserved member count 12.

## 17. Deployment
1. Install backend dependencies using `npm.cmd ci` and frontend dependencies using the existing project workflow.
2. Configure backend environment, encryption key and private persistent volume (or authenticated Cloudinary storage). Back up the key together with encrypted documents; losing it makes originals unreadable.
3. Run `npm.cmd run migrate` in backend. Do not run seed against established production data.
4. Build the frontend. Retain the frontend logo asset used by PDF generation when packaging the backend and retain the bundled font and English OCR data.
5. Run the backend normally with its queue worker, or set `MEMBER_WORKER_ENABLED=false` on web processes and run `npm.cmd run membership:worker` in a supervised worker process sharing the database, storage and key.
6. Allow sufficient memory for native image/PDF processing. Test native package availability on the deployment platform. Keep document storage private and persistent across releases.
7. Retention is disabled by default. `npm.cmd run membership:retention` reports eligible cancelled/unlinked imports; only an explicitly configured policy and `--apply` delete their stored originals. Registered member documents are excluded.

## 18. External configuration remaining
Production storage volume/key, backup policy and worker supervision require deployment configuration. Cloudinary and Azure require organisation-owned credentials if selected. External OCR remains disabled by default pending explicit authorisation.

## 19. Verification limits
No genuine handwriting recognition, live Azure, live Cloudinary membership storage, physical printing, camera capture, or browser desktop/mobile visual acceptance session has been verified. Automated role-page checks do not establish every new import interaction. A full browser end-to-end upload/review/confirmation/retry test remains to be performed. Local OCR results require human correction; they must not be treated as verified member information.
