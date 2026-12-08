# Chiraa SDA Backend

Node.js/Express/PostgreSQL API for the existing frontend. The API is rooted at
`/api/v1` and uses secure HttpOnly cookie sessions, PostgreSQL transactions,
revision ETags and idempotency keys.

## Setup

```sh
cd backend
npm install
cp .env.example .env
npm run setup
npm run dev
```

Create the PostgreSQL database first:

```sql
CREATE DATABASE chiraa_sda;
```

The seed creates the three sample congregations, departments, reporting periods
and eight demo role definitions. Seed credentials are read from `SEED_PASSWORD`
and default to `Demo1234!` locally. Every seed officer receives
`officer@example.com`-style credentials; use `admin@example.com` for the system
administrator.

## Cloudinary media

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and
`CLOUDINARY_API_SECRET` in the backend's local `.env`. These values are used
only by the backend; do not add them to frontend environment files. New WCM
uploads are validated as JPEG, PNG, WebP, GIF or AVIF (8 MB maximum) and stored
as Cloudinary `authenticated` assets. An upload stays private until a WCM page
or section is saved. Saving publishes the content, matching the current WCM
save behavior.

Apply the additive database migration with the existing migration runner:

```sh
npm run migrate
```

The local-media migration has a non-mutating inventory mode:

```sh
npm run media:migrate
```

After confirming that `DATABASE_URL` points to the development database, apply
the migration and verify all Cloudinary assets and WCM references:

```sh
npm run media:migrate -- --apply --confirm-development
npm run media:migrate -- --verify
```

It migrates project-owned images referenced by saved WCM sections and custom
pages, and uploads every image under `frontend/public/images` as a public
Cloudinary website asset. The frontend image references are updated from the
generated database-backed inventory. It does not migrate branding logos or
overwrite existing WCM records. Local image files are retained; do not remove
them until verification and a deployed-site check both pass. External image
URLs are inventoried but not rewritten.
Failed Cloudinary cleanup is queued for retry:

```sh
npm run media:cleanup
```

The current frontend has no member, officer or congregation profile-photo
upload forms. The media schema reserves those scopes, but uploads and
authorization are currently limited to website content.
