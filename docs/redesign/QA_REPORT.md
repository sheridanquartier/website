# Neon Migration QA Report

Status: independently approved after correction cycles; production switch remains pending explicit approval/config switch, provisioning of real Neon admin accounts with matching `public.user_profiles` role/community rows, and normal launch validation. The project photography was approved by the client on 2026-12-03, so image rights are no longer a cutover blocker.
Date: 2026-12-02 (image integration update: 2026-12-03)
Scope: Supabase decommissioning and Neon setup, security corrections from review cycles 1 and 2, and integrated verification

## 1. Current architecture

| Layer | Current implementation |
|---|---|
| Database | Neon PostgreSQL, server-only via `pg`; `DATABASE_URL` pooled, `DATABASE_URL_UNPOOLED` for migrations |
| Authentication | Neon Managed Auth (`@neon/auth`, Better Auth) for admins; shared-password signed cookie for residents |
| Authorization | `public.user_profiles` role + community; a valid Neon session alone grants no admin rights |
| Storage | Private S3-compatible Neon bucket `uploads`; authenticated resident/admin `/api/files/...` reads are `private, no-store`; anonymous direct object-store access returns HTTP 403; the anonymous `/api/files/...` app route returns HTTP 200 only for the exact object currently referenced by a published blog post, otherwise HTTP 401; invalid paths return HTTP 400 and missing objects HTTP 404 |
| Migrations | `migrations/0001_neon_initial.sql`, `migrations/0002_auth_profile_id.sql`, `migrations/0003_security_corrections.sql`, checksummed by `scripts/neon-migrate.mjs` |
| Test branch | `migration-test`; new non-default branches receive a 7-day TTL |
| Production | Existing Vercel deployment is **not switched** to Neon |

The legacy `supabase/` SQL directory was deleted. Runtime is Neon-only. Supabase
is intentionally decommissioned and contains no relevant data. The only Supabase
package in the lockfile is the nested `@supabase/auth-js` inside `@neon/auth`,
which is transitive auth-js internals and intentionally not removed.

## 2. Verified Neon environment

- Neon CLI: **8.24.0**.
- Existing Neon project **`muddy-salad-43096656`** (organisation context), **`production`** branch, **Free** plan, **Frankfurt** region.
- `neon deploy` reported **no changes** for the existing production configuration.
- The isolated **`migration-test`** branch was created with a **7-day TTL**.
- Migrations **`0001`**, **`0002`**, and **`0003`** applied on the test branch.
  - `0003_security_corrections.sql` converts the remaining auth-principal columns
    to `TEXT` and adds the durable, hash-keyed `rate_limit_buckets` table.
- Database smoke test re-run passes: CRUD, transaction rollback, permissions,
  double-booking/overlap protection, and the security corrections.
- Compute suspend/resume measured at **2772 ms**.

## 3. Auth, admin, and storage verification

- Direct Neon Auth live flow passes: signup, session, signout, signin, profile
  mapping, and cleanup.
- Protected admin browser flow with a temporary user passes **3/3**.
- Application admin flow passes with cleanup: event create, read, update, delete,
  and cross-community access returns **403**.
- Password reset is **not implemented in the application**, so it was **not
  tested**.
- Object storage passes direct and app-route upload, download, hash comparison,
  and delete. Anonymous direct object-store access returns **403**.
- Public file behavior: an anonymous `/api/files/...` request returns **200**
  only when the exact object key is currently referenced by a published blog
  post. Publication is revalidated on every request and the response is
  `public, max-age=0, must-revalidate`; any other uploaded object stays private
  and returns **401** without a session. Authenticated residents and admins get
  `private, no-store` responses, invalid paths return **400**, and missing
  objects return **404**. Namespace prefixes (`internal/`, `admin/`) never grant
  public access by themselves.
- Live published-image flow passed: an uploaded image returned anonymous **200**
  while its blog post was published, the same anonymous request returned **401**
  immediately after unpublishing, and the fixtures were cleaned up.

## 4. Durable rate limiting

- `0003_security_corrections.sql` provides `public.rate_limit_buckets`, keyed by a
  SHA-256 hash of the rate-limit identity; raw IP addresses and usernames are not
  stored.
- The limiter resolves the client IP from Vercel-trusted `x-vercel-forwarded-for`
  first and the overwritten `x-forwarded-for` as fallback. Outside Vercel,
  forwarding headers are only trusted with an explicit `TRUST_PROXY` opt-in;
  invalid or missing values collapse to the stable `unknown` bucket.
- Each consume is an atomic database UPSERT. Expired buckets are removed in
  bounded batches on consume, so the table cannot grow without limit.
- Live check with the Vercel-trusted durable IP limiter and rotating usernames:
  **21 attempts** produced HTTP **429**, and the hashed IP bucket held **21**
  requests with hash-only keys. The fixtures were cleaned up.
- Review cycle 2 found that expired buckets could accumulate without bound; the
  bounded cleanup above corrected it.

## 5. Final command evidence

Latest independent lead checks:

| Command | Result |
|---|---|
| `npm test` | **29 files / 281 tests passed**. |
| `npx tsc --noEmit` | Pass; TypeScript clean. |
| `npm run lint` | Pass; ESLint clean. |
| `npm audit --omit=dev` | Production dependencies: **0 vulnerabilities**. |
| `npm run build` | Pass with Next.js **16.4.6**, **38 pages** generated. |
| `npm run test:e2e` | **48 passed**, **1 skipped** intentionally: protected admin pages need persistent credentials that are not present. A separate authorized admin run passed **3/3**. |
| Axe (homepage / login / dashboard) | **0 violations** each. |
| Screenshots | All required widths captured: homepage 375/390/430/768/1024/1440/1920, public routes 390/1440, internal routes and admin login 390/1440. |

The production build emits a `pg` future SSL-mode configuration warning. Current
behavior is **verify-full**; this is a residual future dependency-configuration
risk, not a current failure.

## 6. Security review status

- Review cycle 1 returned **CHANGES_REQUESTED** for image delivery, the auth-ID
  schema, CSRF, the durable rate limiter, and TLS.
- All five cycle-1 items were corrected (schema and limiter in
  `0003_security_corrections.sql`, the rest in application code).
- Review cycle 2 found two further issues: resident image-URL validation accepted
  non-canonical relative forms, and expired IP rate-limit buckets could grow
  without bound. Both are corrected: residents now accept only canonical
  relative `/api/files/...` references (no absolute, protocol-relative,
  backslash, traversal, or foreign-origin values), and expired buckets are
  deleted in bounded batches.
- The final independent security re-review returned **APPROVED**. No BLOCKER or
  MAJOR finding remains; the final documentation-count note was corrected.

## 7. Operational launch preparation and public cutover

Supabase is intentionally decommissioned, contains no relevant data, and is not a
migration source. Nothing from Supabase needs to be transferred or preserved; no
legacy data, password, identity, or storage transfer is required or expected. The
Neon environment starts from a new data, auth, and storage state. No real
production records were migrated, and none were required.

Launch preparation is therefore operational, not a migration:

- Neon admin accounts and their role/community rows in `public.user_profiles`
  must be provisioned explicitly before production use.
- Any desired initial content must be created explicitly in Neon.
- Neon Auth and the private `uploads` bucket must be configured on the target
  branch.
- No production replacement accounts or passwords are migrated from a legacy
  provider; they are created new.

The public Vercel cutover is still pending. It is blocked only by:

- the explicit approval/config switch to the Neon environment,
- provisioning of real Neon admin accounts with matching `public.user_profiles`
  role/community rows,
- normal launch validation (build, smoke tests, role flows).

The project photography was approved by the client on 2026-12-03. The optimized
AVIF derivatives are tracked and published; the source originals remain local.
Image rights are therefore no longer a cutover blocker.

No source-data condition affects the cutover.

## 8. Residual risks

| Risk | Status / mitigation |
|---|---|
| Neon admin/role provisioning | Admin accounts and `user_profiles` roles must be created explicitly before production use; operational setup, not a Supabase migration. |
| Security review | Final independent verdict: **APPROVED** after all BLOCKER/MAJOR findings were corrected. |
| `pg` future SSL-mode configuration | Current behavior is verify-full; track the upstream config change before a future `pg` upgrade. |
| Production Vercel still on old stack | Accepted for this package; switch only after the full release gate: explicit approval/config switch, real Neon admin account and `public.user_profiles` role/community provisioning, and launch validation. |
| Historical Supabase comments remain | Historical comments only; no runtime imports, dependencies, or env reads. |
| Published redesign images | Approved by the client on 2026-12-03; optimized derivatives are tracked and public, source originals remain local. |
| Local `.env.local` still has legacy keys | Ignored local file; do not copy to Vercel or examples; runtime no longer reads them. |
| Transitive `@supabase/auth-js` under `@neon/auth` | Accepted SDK internals; not a direct dependency. |

## 9. Release position

- Code checks pass for correction cycle 2.
- Neon is verified on the isolated `migration-test` branch.
- Supabase is intentionally decommissioned and contains no relevant data; no
  data, identity, or storage transfer is required or expected, and none was
  performed.
- No real production records were migrated, and none were required.
- Production is not switched, and no production environment or deployment was changed.
- The public Vercel cutover remains blocked only by explicit approval/config
  switch, provisioning of real Neon admin accounts with matching
  `public.user_profiles` role/community rows, and normal launch validation.
- Any desired initial content must be provisioned explicitly before production
  use.
- The approved project photography was integrated on 2026-12-03: optimized AVIF
  derivatives are tracked under `public/images/redesign/`, source originals remain
  local, and no prototype flag is required.
- Final independent security review verdict: **APPROVED**.
- Local checkpoint commit `b3eef2a` was created; no push or public deployment
  was performed.

## 10. Public redesign verification – 2026-12-03

This section is a separate, revision-bound verification of the public redesign on
the current working tree. It does not replace, update, or reinterpret the
historical Neon migration evidence in sections 1–9; the historical test and
verification numbers above remain in their original dated context.

### Prior test-correction package command evidence (historical)

The following table is retained unchanged from the earlier revision-bound
test-correction package. The later homepage/terminology package evidence is
recorded separately below and does not overwrite these historical numbers.

Test-correction package re-run for `test/lib/publicProjects.test.ts` (the
production sources and the parallel `MobileHome.tsx` centralization were already
in the working tree when these commands ran):

| Command | Result |
|---|---|
| `npx vitest run test/lib/publicProjects.test.ts` | **28 tests passed** (26 before the added source-surface regression checks). |
| `npm test` | **30 files / 309 tests passed** on the final run. An earlier revision-bound run passed **30 files / 307 tests** and is retained as evidence before the two new regression tests (see the flake note below). |
| `npx tsc --noEmit` | Pass; TypeScript clean (**exit 0**). |
| `npx eslint test/lib/publicProjects.test.ts` | Pass; ESLint clean (**exit 0**). |
| `npm run lint` | Pass; ESLint clean (**exit 0**). |
| `git diff --check` | Pass; no whitespace errors (**exit 0**). |
| `npm run build` | Pass with Next.js **16.4.6**, **38 pages** generated (prior revision-bound run; not re-executed for this test-only package). |
| `npx playwright test e2e/public-smoke.spec.ts e2e/screenshots.spec.ts e2e/axe.spec.ts` | **32 passed (42.1 s)** (prior revision-bound run; not re-executed for this test-only package). |

Axe results from that Playwright run:

- homepage: **0 violations**
- login: **0 violations**
- authenticated dashboard: **0 violations**, **1 incomplete**

A separate, temporary browser QA pass covered six public routes (`/`,
`/projekte`, `/projekte/sheridan-junia`, `/projekte/wagnisshare`,
`/projekte/wogenau`, `/quartier`) at 390 px and 1440 px. All **12/12 Axe
scans** reported **0 violations**. The same pass found **no horizontal
overflow**, **all images loaded**, and passing metadata, Steckbrief fact order,
and navigation checks (`failures: []`).

### Homepage/terminology package command evidence – 2026-12-03

This package only changed `test/lib/publicProjects.test.ts`,
`test/app/public-pages.test.ts`, and this report. It ran after the parallel
terminology correction had finished. Exact results:

| Command | Result |
|---|---|
| `npx vitest run test/lib/publicProjects.test.ts test/app/public-pages.test.ts` | **2 files / 42 tests passed** (0 failed). |
| `npm test` | **30 files / 314 tests passed** (0 failed). |
| `npx tsc --noEmit` | Pass; TypeScript clean (**exit 0**). |
| `npx eslint test/lib/publicProjects.test.ts test/app/public-pages.test.ts` | Pass; ESLint clean (**exit 0**). |
| `git diff --check` | Pass; no whitespace errors (**exit 0**). |

The public-project tests now assert the approved Sheridan Steckbrief exactly,
check that each project exposes exactly three distinct card facts led by
`33`, `46`, and `55 Wohnungen`, and require the complete serialized Sheridan
object to contain `33 Wohnungen` and `Osteopathiepraxis` while rejecting
`32 Wohnungen`. The recursive source scan over `app/`, `components/`, and `lib/`
now rejects only the outdated `32 Wohnungen`; `33 Wohnungen` is explicitly
allowed.

The public-page tests render the homepage from its React tree and assert the
approved hero copy, the `Aktuell im Quartier`, `Was in unserer Nachbarschaft
passiert.`, `Alles Wichtige für unseren gemeinsamen Alltag.`, and `Drei
Wohnprojekte – eine Nachbarschaft.` headings, the six everyday labels in order,
the portal terminology (`Bewohnerportal`, and `Mein Quartier öffnen` when
logged in), the absence of visible `Skills`/`Skillpool` wording, and a footer
without `Projekt-Admin`. These checks use rendered text and structure only and
do not assert Tailwind classes or technical route slugs.

### Intermittent existing auth tamper-test flake

The full unit suite is **not deterministically green** in this working tree.
During earlier full-suite runs in this revision, single full-suite runs each
produced one tamper-test failure: once in `test/lib/auth/internal.test.ts` and
once in `test/lib/auth/cookies.test.ts`. Targeted reruns of the affected tests
and complete full-suite reruns passed. The final run for this package passed
**30 files / 309 tests**; the retained prior full run passed **30 files / 307
tests**.

This is an existing auth test-harness flake / security-test-hardening risk that
is outside the public redesign/UI package. It was not weakened, skipped, or
hidden, and no product code was changed to mask it. The green suite results above
must therefore be read together with this observed intermittency, not as a claim
of a deterministically green suite. The later homepage/terminology package
completed a single full run with **30 files / 314 tests passed**; that result is
recorded above and does not retroactively change the historical flake note.

### Sheridan content decision

**Updated per user approval:** the public Sheridan content now states
`33 Wohnungen` and names the `Osteopathiepraxis` as the project's practice. This
explicitly supersedes the earlier neutralization decision that withheld both
`32` and `33`; `33 Wohnungen` is approved public content, not a forbidden value.

The exact Steckbrief is Umfang `3 Häuser · 33 Wohnungen`, Bauweise `Holzbau über
einer Tiefgarage`, Gemeinschaft `5 Gemeinschaftsorte · 1 Osteopathiepraxis`,
Status `Realisierung 2021–2024`. The project cards lead with `33 Wohnungen`
(Sheridan Park & Junia), `46 Wohnungen` (wagnisSHARE), and `55 Wohnungen`
(WOGENAU), each with exactly three distinct card facts.

The regression test serializes the complete Sheridan `PublicProject` object, so
`title`, `eyebrow`, `address`, `portraitHeading`, `website`, `cta`, and every
other public field are covered automatically instead of a hand-picked subset.
It asserts that `33 Wohnungen` and `Osteopathiepraxis` are present and that
`32 Wohnungen` is absent anywhere in that serialized project.

A separate recursive source-surface test scans every `.ts`/`.tsx` file under
`app/`, `components/`, and `lib/` (ignoring test and build directories) and
rejects only the exact outdated string `32 Wohnungen`. It does not ban
`33 Wohnungen`. An additional check verifies that `MobileHome` consumes the
central `@/lib/publicProjects` and `@/lib/projectAssets` modules and contains no
legacy local project image directories (`/images/SheridanParkUndJunia/`,
`/images/Wagnis/`, `/images/Wogenau/`) or the outdated `32 Wohnungen` count.

Full console output was captured in the execution context. This report records
the reproducible commands and results; no sensitive logs are committed.

> **Superseded status note (2026-12-04):** The project status wording quoted in
> this historical section, in particular the Sheridan Status
> `Realisierung 2021–2024` and the previously published WOGENAU
> `Baujahr 2023–2026` / announced-move-in wording, is superseded by the
> operator-confirmed move-in dates recorded in section 12. The historical text
> above is retained unchanged as a record of its dated verification context.

## 11. WOGENAU visualisation verification – 2026-12-03

This section is a separate, revision-bound verification of the approved WOGENAU
visualisation asset and its delivered file fingerprint. It does not replace or
reinterpret the evidence in sections 1–10; those historical numbers remain in
their original dated context.

### Scope and dependency change

- Only the test-layer and dependency-metadata files were touched for this
  verification: `test/lib/projectAssets.test.ts`, `package.json`,
  `package-lock.json`, and this report. No product code, asset manifest, or
  binary/asset file was modified.
- A later badge-visibility package touched only
  `test/app/public-pages.test.ts`,
  `test/components/image-render-contract.test.ts`, and this report. No product,
  asset-manifest, package, or binary/asset file was modified for that package.
- `sharp` is now an explicit dev dependency (`"sharp": "^0.35.6"`). It resolves
  to the already-present, compatible `sharp@0.35.6` that Next.js previously
  pulled in transitively. No other package version was changed. The lockfile
  diff only adds the root devDependency entry and marks the existing `sharp`
  and `@img/colour` entries `devOptional` instead of `optional`.

### Sharp decoder test

`test/lib/projectAssets.test.ts` now decodes exactly
`/images/redesign/wogenau/wogenau-visualisierung-ansicht.avif` with `sharp` and
asserts the delivered fingerprint:

- SHA-256 exactly
  `25ef8b12214ffa64eaa267b3beb21520555be0e2dac2339a251e4ba1274501b1`.
- File size exactly **441182 bytes**, additionally checked to stay within
  **500 KiB** (`<= 512000` bytes).
- `sharp().metadata()` format matches the AVIF/HEIF container the library
  actually reports (robust regex `^(heif|avif)$`; this build reports `heif`).
- Width **1920**, height **1280**, colour space **`srgb`**, `hasAlpha` **false**.
- `sharp().stats().isOpaque` is **true** (fully opaque).

The general asset-manifest tests were **not** left unchanged. They were
updated for mixed image types, for the hero/gallery separation (the WOGENAU
rendered hero is labelled but excluded from the photo-only gallery), and for
the exact WOGENAU asset rules (one unique rendered visualisation plus the six
approved gallery photos). They were also extended with the `sharp` decoding
invariants above.

### Command evidence (WOGENAU visualisation package, prior revision)

These counts were recorded before the badge-visibility tests below were added.
They remain the evidence for the sharp decoder package only.

| Command | Result |
|---|---|
| `npx vitest run test/lib/projectAssets.test.ts test/lib/publicProjects.test.ts test/app/public-pages.test.ts test/components/image-render-contract.test.ts` | **4 files / 65 tests passed** (0 failed). The pre-package targeted baseline was **64/64**; the new sharp decoder test adds the **+1** to 65. |
| `npm test` | **30 files / 319 tests passed** (0 failed). |
| `npx tsc --noEmit` | Pass; TypeScript clean (**exit 0**). |
| `npx eslint test/lib/projectAssets.test.ts` | Pass; ESLint clean (**exit 0**). |
| `npm run lint` | Pass; ESLint clean across the repository (**exit 0**). |
| `git diff --check` | Pass; no whitespace errors (**exit 0**). |
| `npx playwright test e2e/screenshots.spec.ts --grep "homepage @ 390px\|homepage @ 1440px\|/projekte/wogenau @ 390px\|/projekte/wogenau @ 1440px"` | **4 passed (10.4 s)** — homepage and `/projekte/wogenau`, each at 390 px and 1440 px. |

The Playwright run captured these local QA artifacts:

- `Bilder/qa-screenshots/home-390.png`
- `Bilder/qa-screenshots/home-1440.png`
- `Bilder/qa-screenshots/projekt-wogenau-390.png`
- `Bilder/qa-screenshots/projekt-wogenau-1440.png`

These screenshots are **gitignored QA artifacts and are not committed**.
`Bilder/` is ignored via `.gitignore:41:Bilder/`, confirmed with
`git check-ignore -v`.

### Visual review

The Lead's visual review confirmed correct framing/layout for the homepage and
WOGENAU views at both 390 px and 1440 px.

### Visible badge render tests and badge-package command evidence – 2026-12-03

The badge package renders the actual page/component trees (with the existing
`cookies`/blog-repository mocks) and additionally renders the collected
`AssetLabel` elements with `renderToStaticMarkup`. It does not rely on
source-string grep for the visible label.

- Homepage: exactly two visible `Visualisierung` badges, one compact badge in
  the hero triptych and one regular badge on the WOGENAU project card. The
  other four `AssetLabel` slots (Sheridan/wagnis hero and card) stay unlabelled.
- `/projekte`: exactly one regular `Visualisierung` badge on the WOGENAU card.
- WOGENAU detail: exactly one `Visualisierung` badge on the hero. The gallery
  renders no `AssetLabel`, contains no `asset.label`, and none of its six photos
  is the rendered visualisation asset.
- `MobileHome`: exactly one regular `Visualisierung` badge on the WOGENAU card.
- `AssetLabel` emits no markup at all for unlabelled assets, so Sheridan and
  wagnis never show an empty badge shell.

The asserted badge text is tied to `projectAssets.wogenau.hero.label` and
`projectAssets.wogenau.card.label` (both exactly `Visualisierung`). The tests
expand the detail pages' returned `ProjectShowcasePage` element so the shared
showcase component is rendered instead of only inspecting the page shell.

| Command | Result |
|---|---|
| `npx vitest run test/app/public-pages.test.ts test/components/image-render-contract.test.ts` | **2 files / 25 tests passed** (0 failed). |
| `npx vitest run test/lib/projectAssets.test.ts test/lib/publicProjects.test.ts test/app/public-pages.test.ts test/components/image-render-contract.test.ts` | **4 files / 72 tests passed** (0 failed). |
| `npm test` | **30 files / 326 tests passed** (0 failed). |
| `npx tsc --noEmit` | Pass; TypeScript clean (**exit 0**). |
| `npx eslint test/app/public-pages.test.ts test/components/image-render-contract.test.ts` | Pass; ESLint clean (**exit 0**). |
| `npm run lint` | Pass; ESLint clean across the repository (**exit 0**). |
| `git diff --check` | Pass; no whitespace errors (**exit 0**). |
| `npx playwright test e2e/screenshots.spec.ts --grep "homepage @ 390px\|homepage @ 1440px\|/projekte/wogenau @ 390px\|/projekte/wogenau @ 1440px"` | **4 passed (10.2 s)** — homepage and `/projekte/wogenau`, each at 390 px and 1440 px. Optional screenshot subset only; not a new badge-specific assertion. |

No product, asset-manifest, package, or binary file was changed by this badge
package; the full unit count increases from **319** to **326** through the new
render/contract tests.

No sensitive logs are committed; only the reproducible commands and results
above are recorded.

## Project move-in dates – operator confirmation 2026-12-04

The operator explicitly confirmed the public project move-in dates on
**2026-12-04**. These are approved public facts, not estimates, and they replace
the earlier status wording quoted elsewhere in this report. The earlier dated
sections are retained unchanged as historical records; where their status text
conflicts, this section controls.

| Project | Status fact | Third project-card fact |
|---|---|---|
| Sheridan Park & Junia (`sheridan-junia`) | `Einzug im Mai 2025` | `Einzug im Mai 2025` |
| wagnisSHARE (`wagnisshare`) | `Einzug im April 2026` | `Einzug im April 2026` |
| WOGENAU (`wogenau`) | `Einzug im November 2026` | `Einzug im November 2026` |

The WOGENAU project no longer contains any of the obsolete formulations
`Bezug war ab Mai 2026 angekündigt`, the `letzte Wohnung … Juni 2026`
assignment claim, or `Fertigstellung voraussichtlich Sommer 2026`. Its complete
serialized `PublicProject` contains `Einzug im November 2026`.

Regression coverage in this package is limited to
`test/lib/publicProjects.test.ts`, `test/app/public-pages.test.ts`, and this
report. No product file was changed by this test/documentation package.

- `test/lib/publicProjects.test.ts` asserts the exact four Steckbrief facts per
  project (including the confirmed Status) and the exact three card facts per
  project, and requires the third card fact to equal that project's Status. It
  serializes the complete WOGENAU project and rejects the obsolete
  announced-move-in, last-unit, June-2026, and Sommer-2026 wording.
- `test/app/public-pages.test.ts` renders the homepage React tree and inspects
  each project card's own `<article>` subtree. Every card must contain its own
  confirmed move-in month and must not contain either other project's move-in
  month, so a swapped date mapping fails without any CSS-class assertion.

### Reproducible command evidence

Commands were run after the parallel product content update was present in the
working tree:

| Command | Result |
|---|---|
| `npx vitest run test/lib/publicProjects.test.ts test/app/public-pages.test.ts` | **2 files / 48 tests passed** (0 failed). |
| `npm test` | **30 files / 327 tests passed** (0 failed). |
| `npx tsc --noEmit` | Pass; TypeScript clean (**exit 0**). |
| `npx eslint test/lib/publicProjects.test.ts test/app/public-pages.test.ts` | Pass; ESLint clean (**exit 0**). |
| `npm run lint` | Pass; ESLint clean across the repository (**exit 0**). |
| `git diff --check` | Pass; no whitespace errors (**exit 0**). |

## Public homepage privacy reduction – 2026-12-04

### User decision

The operator decided that the public homepage must not surface internal
resident content. The sections `Aktuell im Quartier` / `Was in unserer
Nachbarschaft passiert.` (news preview and its empty state) and `Unser
gemeinsamer Alltag` / `Alles Wichtige für unseren gemeinsamen Alltag.`
(everyday function grid and its resident-portal CTA) were removed from the
public homepage. The generic hero link `Bewohnerportal` remains.

### Resulting public homepage order

The public homepage contract is now exactly:

1. **Hero** — H1 `Drei Wohnprojekte. Eine Nachbarschaft.`
2. **Wohnprojekte** — H2 `Drei Wohnprojekte – eine Nachbarschaft.`
3. **Orientierung / Quartierskarte** — H2 `Das Quartier auf einen Blick.`

The removed headings and eyebrows (`Aktuell im Quartier`, `Was in unserer
Nachbarschaft passiert.`, `Unser gemeinsamer Alltag`, `Alles Wichtige für
unseren gemeinsamen Alltag.`) must not render. The homepage no longer performs
any blog repository query and therefore has no news preview or news empty state.

### Scope clarification

This change is limited to the public homepage. `/neuigkeiten`, the single-article
route, and the internal routes (`/intern/...`, admin areas) were **not deleted
and not changed** in this task. The public `/neuigkeiten` list and article pages
retain their existing repository-driven behavior and image handling.

### Test coverage and evidence

This package changed only `test/app/public-pages.test.ts` and this report. No
product file was changed by this test/documentation package; the product change
was already present in the working tree.

- The former homepage blog empty-state test was replaced by a negative test that
  renders `HomePage`, asserts that neither `listPublishedBlogPosts` nor
  `getPublishedBlogPostBySlug` is called (with no blog mock configured), and
  asserts that the removed news/alltag copy is not rendered.
- The homepage copy/order test now inspects the real heading elements and
  requires exactly Hero-H1 → Wohnprojekte-H2 → Orientierung-H2, and rejects the
  removed headings and eyebrows.
- The former six-everyday-functions test was replaced by a negative test over the
  `HomePage` render tree only, so `Kalender`, `Raumbuchung`, `Schwarzes Brett`,
  `Verleihpool`, and `Nachbarschaftshilfe` cannot pass as public homepage
  function cards; inspecting only `HomePage` avoids false positives from
  `Navigation`, `MobileHome`, and other internal components.
- The portal-terminology test now checks only the `Bewohnerportal` CTA (and no
  longer expects `Nachbarschaftshilfe`); the logged-in `Mein Quartier öffnen`
  CTA test remains.
- The homepage news-image test was removed. The equivalent public `/neuigkeiten`
  list image test was already present and is not duplicated.

The operator-confirmed move-in date / project card assertions were retained
unchanged.

| Command | Result |
|---|---|
| `npx vitest run test/app/public-pages.test.ts test/lib/publicProjects.test.ts` | **2 files / 47 tests passed** (0 failed). |
| `npm test` | **30 files / 326 tests passed** (0 failed). |
| `npx tsc --noEmit` | Pass; TypeScript clean (**exit 0**). |
| `npx eslint test/app/public-pages.test.ts test/lib/publicProjects.test.ts` | Pass; ESLint clean (**exit 0**). |
| `npm run lint` | Pass; ESLint clean across the repository (**exit 0**). |
| `git diff --check` | Pass; no whitespace errors (**exit 0**). |
