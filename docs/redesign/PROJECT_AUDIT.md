# Project Audit — Sheridan Quartier

Status: historical pre-migration baseline audit for the redesign asset/licensing package
Audit date: 2026-12-02
Baseline commit: `a716edd` (`origin/main`, also `main` at audit start)

**Important:** this audit describes the Supabase-era baseline before the Neon
migration. It is retained as historical context only. The current architecture is
Neon PostgreSQL, Neon Managed Auth, and private S3-compatible Neon storage; see
`README.md`, `ENTWICKLUNG.md`, and `QA_REPORT.md`. Supabase is intentionally
decommissioned and contains no relevant data. The existing Vercel production is
not switched to Neon; no data, identity, or storage transfer was required, and
none was performed.

## 1. Executive summary

Sheridan Quartier is a public Next.js App Router application for three neighbouring
housing communities in Augsburg:

- Sheridan Park & Junia
- wagnisSHARE
- WOGENAU

The repository is public at <https://github.com/sheridanquartier/website>. The current
production deployment is <https://sheridanquartier.vercel.app>.

The client approved the project photography on 2026-12-03. The optimized AVIF
derivatives are tracked under `public/images/redesign/` and may be deployed; the
high-resolution originals remain local in the ignored `Bilder/redesign-sources/`
directory. The former `public/prototype-assets/` copy path is obsolete and stays
ignored to avoid accidental commits. No source original may be committed or
deployed.

This package originally added documentation and a local prototype preparation
script; the approved-asset integration now also updates `lib/projectAssets.ts`,
tests, and the public image derivatives.

## 2. Repository and deployment snapshot

| Item | Finding |
|---|---|
| Visibility | Public GitHub repository |
| Remote | `git@github.com:sheridanquartier/website.git` |
| Baseline branch | `main` |
| Baseline commit | `a716edd` |
| Baseline relation | `main` matched `origin/main` at audit start |
| Deployment | Vercel, <https://sheridanquartier.vercel.app> |
| CI configuration | None found |
| `vercel.json` | Not present |
| Existing tracked image binaries | 113 files under `public/images/` (legacy content, not part of this redesign package) |
| Redesign image derivatives tracked | 26 approved AVIF files under `public/images/redesign/` (source originals remain ignored) |

The shared checkout contained unrelated, in-progress redesign changes while this
documentation package was prepared. They are not part of this package and must be
reviewed and validated separately before merging. This audit describes the
`a716edd` baseline plus explicit redesign constraints.

## 3. Baseline verification

The lead recorded the following results on clean `main` before the redesign work:

| Command | Result |
|---|---|
| `npm test` | Passed: 12 test files, 27 tests |
| `npm run lint` | Clean |
| `npx tsc --noEmit` | Clean |
| `npm run build` | Success |
| Build route count | 32 static/dynamic routes |

The source tree at baseline contains 27 page files and 9 API route handlers. The
build count above is recorded as supplied and includes framework-generated routes.

## 4. Architecture at baseline (historical, pre-Neon)

### 4.1 Technology stack at baseline

| Layer | Implementation |
|---|---|
| Framework | Next.js 14.2 App Router |
| UI runtime | React 18.3 |
| Language | TypeScript 5.6 |
| Styling | Tailwind CSS 3.4 plus CSS custom properties in `app/globals.css` |
| Database | Supabase PostgreSQL with Row Level Security |
| Auth | Supabase Auth for admins; shared-password cookie auth for residents |
| Cookie signing | `jose` `SignJWT`, HS256 |
| Dates | `date-fns` |
| Markdown | `react-markdown` in public blog posts |
| Images | `next/image`; Supabase Storage for user uploads |
| PWA | Web app manifest, service worker, install/registration clients |
| Deployment | Vercel |

The code is server-components-first. Public data reads use the Supabase server
client; interactive admin and internal forms are client components. Privileged API
routes re-check the session before using the Supabase service-role client.

### 4.2 Route inventory at baseline

Public pages:

| Route | Purpose |
|---|---|
| `/` | Home page, community overview, latest public news |
| `/projekte/sheridan-junia` | Project portrait |
| `/projekte/wagnisshare` | Project portrait |
| `/projekte/wogenau` | Project portrait |
| `/neuigkeiten` | Public news index |
| `/neuigkeiten/[slug]` | Public news article |
| `/quartier` | Embedded Google map and project legend |
| `/login` | Resident password login |
| `/impressum` | Legal notice |
| `/datenschutz` | Privacy notice |
| `/admin/login` | Admin login page (source route group: `(auth)`) |

Resident area, protected by the shared-password session:

| Route | Purpose |
|---|---|
| `/intern/dashboard` | Resident dashboard |
| `/intern/schwarzes-brett` | Offers, requests, and exchange posts |
| `/intern/tauschboerse` | Redirects to `/intern/schwarzes-brett` |
| `/intern/skills` | Skill offers and requests |
| `/intern/verleihpool` | Shared lending pool |
| `/intern/kalender` | Events calendar |
| `/intern/raumbuchungen` | Shared-space overview |
| `/intern/raumbuchungen/gaesteappartement` | Guest apartment details |
| `/intern/raumbuchungen/gemeinschaftsraum` | Community room details |

Admin area, protected by Supabase Auth:

| Route | Purpose |
|---|---|
| `/admin/dashboard` | Admin overview |
| `/admin/blog` | Blog CRUD and publishing |
| `/admin/kalender` | Event CRUD |
| `/admin/schwarzes-brett` | Board moderation |
| `/admin/skills` | Skill moderation |
| `/admin/tauschboerse` | Redirects to `/admin/schwarzes-brett` |
| `/admin/verleihpool` | Lending-pool CRUD |

API route handlers:

| Route | Purpose |
|---|---|
| `POST /api/auth/login` | Resident password login, sets signed cookie |
| `POST /api/auth/logout` | Clears resident cookies |
| `POST /api/admin/login` | Admin username/password login via Supabase Auth |
| `POST /api/admin/logout` | Admin sign-out |
| `GET, POST /api/intern/posts` | List/create board posts |
| `PATCH, DELETE /api/intern/posts/[id]` | Update/delete own post |
| `GET, POST /api/intern/trades` | List/create skill trades |
| `PATCH, DELETE /api/intern/trades/[id]` | Update/delete own trade |
| `POST /api/intern/upload-image` | Image upload to Supabase Storage |

### 4.3 Authentication and roles

Resident access:

- Shared password from `INTERNAL_PASSWORD`.
- Login sets `quartier_session`, a signed HS256 JWT cookie with an `ownerId` and
  session id. It is `HttpOnly`, `SameSite=Strict`, and secure in production.
- A legacy `quartier_owner` cookie is written for compatibility; ownership checks
  are bound to the validated session, not trusted from the legacy cookie.
- Middleware protects `/intern/:path*`; API routes additionally require a valid
  session.
- Baseline lifetime is 90 days in the cookie payload and cookie `maxAge`.

Admin access:

- Supabase Auth email/password. Public usernames are mapped to local
  `@quartier-admin.local` identities.
- Roles are `community_admin` and `superadmin`.
- Community admins are scoped to one of `sheridan-junia`, `wagnisshare`, or
  `wogenau`; superadmins can see all communities.
- Role and community are read from `app_metadata` in application code. The
  Supabase SQL baseline also contained compatibility checks against
  `user_metadata`; that mismatch is a hardening item, not an authorization model
  to document as intended.
- `app/admin/(protected)/layout.tsx` redirects users without a valid role.
- RLS policies scope community-admin writes to their community.

### 4.4 Data model

Baseline tables:

| Table | Purpose |
|---|---|
| `posts` | Blackboard offers, requests, and exchanges |
| `trades` | Skill offers and requests |
| `blog_posts` | Public news with draft/published state |
| `events` | Calendar events |
| `lend_items` | Shared lending-pool items |

Communities use the enum-like values `sheridan-junia`, `wagnisshare`, and
`wogenau`. RLS is the main data-isolation layer; API routes also validate input,
same-origin requests, and ownership.

Uploaded images go to the Supabase Storage bucket `quartier-images`. The internal
upload endpoint limits files to 1 MB and accepts JPEG, PNG, or WebP after content
signature validation.

### 4.5 Presentation and PWA

- Root layout loads Manrope (body) and Cormorant Garamond (display) via
  `next/font`.
- Desktop pages use an editorial layout with `container-custom`, rounded panels,
  and CSS custom-property colours.
- Mobile uses an app-like shell: fixed app header, bottom tab bar, safe-area
  padding, grouped list surfaces, and native system fonts.
- `app/manifest.ts`, `public/sw.js`, `PwaClient`, install components, and the root
  metadata provide the PWA shell.
- Security headers are set in `next.config.js`, including CSP, HSTS,
  `X-Frame-Options`, and a restrictive image allow-list.

## 5. Documentation discrepancies found

Existing README/development prose does not consistently match the code.

| Claim in existing docs | Actual baseline |
|---|---|
| “JWE” / JSON Web Encryption | `jose.SignJWT` with HS256; this is a signed JWT/JWS, not encrypted JWE |
| “7 days” cookie lifetime | 90 days in the JWT expiry and cookie `maxAge` |
| Set `user_metadata.community` | Code reads `app_metadata`; SQL baseline also tolerates `user_metadata`, which should be removed |
| “260 Wohnungen” on the home page | Baseline home renders `133` (32 + 46 + 55); project pages show 32, 46, 55 |
| Copy `../Bilder/*` into `public/images/` | Superseded: photography approved 2026-12-03; only optimized derivatives under `public/images/redesign/` are tracked while originals stay ignored |
| Stale gallery filenames in README | Actual filenames are in `public/images/` and project page data |

The Sheridan unit count is disputed: the Lattke page says 32, the official project
site says 33. The redesign must avoid a definitive disputed count in new copy.
That also means a combined “133/134/260 apartments” headline should not be used.

## 6. Redesign asset position

Status update 2026-12-03: the client approved the project photography for this
public website. The pre-approval “rights-unresolved” audit position is superseded.

- Source originals live under `Bilder/redesign-sources/`; `Bilder/` is ignored.
- Approved optimized AVIF derivatives are tracked under `public/images/redesign/`
  and are delivered publicly.
- The former preparation script has been removed. The obsolete
  `public/prototype-assets/` path remains ignored to avoid accidental commits.
- `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS` is removed; no redesign feature flag is
  read or required.
- Approval status, credits, and published derivatives are recorded in
  `IMAGE_SOURCES.md`.
- The pre-existing 113 tracked files under `public/images/` remain legacy content
  outside this manifest.

## 7. Risks and open items

1. **Approved assets only.** The client approved the photography on 2026-12-03.
   Publish only the derivatives and attribution recorded in `IMAGE_SOURCES.md`.
2. **Originals must stay ignored.** A force-add or manual copy of
   `Bilder/redesign-sources/` or `public/prototype-assets/` into tracked `public/`
   would leak local source material.
3. **Derivative drift.** Regenerating an image from a different or lower-quality
   original could break the documented mapping; keep the AVIF files and manifest
   in sync.
4. **Content conflicts.** Sheridan’s 32/33 count and the combined unit count are
   disputed; WOGENAU current photos show a completing/occupied building and must
   not be presented as the old visualization.
5. **Uncommitted redesign work.** The shared working tree contains broad changes
   outside this package. Baseline results should be re-run after that work is
   integrated.
6. **No CI.** There is no automated check that would catch tracked originals or a
   missing published derivative.
7. **Legacy image rights.** The already-tracked `public/images/` set is outside
   this manifest and has no recorded clearance in the repository.
8. **Source provenance.** Several original asset URLs and per-file credits were
   not captured in this package; do not infer them. See `IMAGE_SOURCES.md`.

## 8. Source-of-truth order

For redesign decisions, use this order:

1. The documented approval and derivative mapping in `IMAGE_SOURCES.md`.
2. Verified project facts and official project sites.
3. Repository code and deployment configuration.
4. This documentation set.
5. Older README/ENTWICKLUNG prose, which contains known discrepancies.

Related documents:

- `QA_REPORT.md` — current Neon migration and verification state (supersedes the
  architecture sections above)
- `IMPLEMENTATION_PLAN.md`
- `DESIGN_SYSTEM.md`
- `IMAGE_SOURCES.md`
- `DEPLOYMENT_NOTES.md`
