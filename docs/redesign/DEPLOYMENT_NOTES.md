# Deployment Notes — Redesign Assets

Status: operational guidance for the redesign package
Production URL: <https://sheridanquartier.vercel.app>
Repository: <https://github.com/sheridanquartier/website> (public)

Current runtime target: Neon PostgreSQL, Neon Managed Auth, and a private
S3-compatible Neon bucket.
Current production state: **not switched** to Neon. The existing Vercel production
still runs the pre-migration deployment. Supabase is intentionally decommissioned
and contains no relevant data, so no legacy data, identity, or storage transfer
was or is required.

## 1. Deployment snapshot

| Item | Finding |
|---|---|
| Host | Vercel |
| Production URL | <https://sheridanquartier.vercel.app> |
| Baseline commit | `a716edd` |
| CI pipeline | None found |
| `vercel.json` | Not present |
| Current deployment trigger | Presumed Vercel Git integration; no repository config confirms it |

Because there is no CI or checked-in Vercel configuration, these checks are manual.
Treat them as release gates, not optional advice.

## 2. Environment variables

Required by the application:

| Variable | Scope | Notes |
|---|---|---|
| `DATABASE_URL` | Server only | Pooled Neon application connection |
| `DATABASE_URL_UNPOOLED` | Server only | Direct connection for migrations |
| `NEON_AUTH_BASE_URL` | Server only | Neon Managed Auth base URL |
| `NEON_AUTH_JWKS_URL` | Server only | Neon Auth JWKS URL |
| `NEON_AUTH_COOKIE_SECRET` | Server only | At least 32 characters |
| `AWS_ACCESS_KEY_ID` | Server only | Private S3-compatible storage |
| `AWS_SECRET_ACCESS_KEY` | Server only | Private S3-compatible storage |
| `AWS_ENDPOINT_URL_S3` | Server only | Branch storage endpoint |
| `AWS_REGION` | Server only | Storage region |
| `INTERNAL_PASSWORD` | Server only | Shared resident password |
| `COOKIE_SECRET` | Server only | At least 32 characters |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical public origin |
| `NEXT_PUBLIC_BASE_URL` | Public | Public origin for protected file URLs |

No Supabase variables are part of the runtime configuration.

### Build-time versus runtime environment scope

The PostgreSQL pool is created lazily on the first actual `query()` or
`withTransaction()` call. Importing routes or repositories therefore does not
require `DATABASE_URL`, and a Vercel build can succeed without it.

That build success is **not** a functioning deployment. Set `DATABASE_URL` and
the related Neon server variables (`DATABASE_URL_UNPOOLED` where migrations are
run, plus the Neon Auth and storage values) separately for the Vercel **Preview**
and **Production** environments. Without `DATABASE_URL` at runtime, database
operations fail closed with the generic `DATABASE_URL ist nicht konfiguriert.`
error; Preview and Production must each be configured and smoke-tested.

### Client-IP trust for rate limiting

Vercel overwrites `x-forwarded-for` at its edge, so rate limiting uses
`x-vercel-forwarded-for` first and the overwritten `x-forwarded-for` as a
fallback. Only a single `net.isIP`-validated value is used; anything else becomes
the stable `unknown` bucket.

Outside Vercel, forwarding headers are accepted only as a development/test
convenience. On an arbitrary self-hosted production deployment they must not be
trusted unless a trusted reverse proxy overwrites them **and** the operator sets:

| Variable | Scope | Notes |
|---|---|---|
| `TRUST_PROXY` | Server only, optional | Set to a truthy value only when a trusted proxy overwrites the forwarding headers |

Without `TRUST_PROXY`, self-hosted production requests are placed in the shared
`unknown` bucket (fail-closed). Vercel needs no new secret or variable.

Redesign asset configuration:

The former `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS` flag is obsolete. It is no
longer read at build time or runtime, and no redesign-specific environment
variable is required. The approved, optimized AVIF derivatives are tracked under
`public/images/redesign/` and are served like any other public image.

## 3. Asset deployment policy

1. Source originals stay in `Bilder/redesign-sources/`; `Bilder/` is git-ignored.
2. Approved optimized derivatives are tracked under `public/images/redesign/` and
   may be committed and delivered publicly.
3. Do not commit source originals, legacy `public/prototype-assets/`, or any
   lower-resolution duplicate when a better original exists.
4. Do not upscale images. Preserve the original aspect ratio and use AVIF
   quality ~65–75.
5. The legacy preparation script has been removed. Keep the obsolete
   `public/prototype-assets/` path ignored and out of build/deploy pipelines.
6. Rights/approval status is recorded in `IMAGE_SOURCES.md` as
   “Vom Auftraggeber am 2026-12-03 zur Verwendung freigegeben” / approved.

The pre-existing `public/images/` legacy tree is outside this manifest and is not
used by the redesign project pages.

## 4. Working with approved derivatives

The public project pages read `lib/projectAssets.ts` unconditionally. There is no
feature flag and no runtime branch to obsolete local copies.

- Published files: `public/images/redesign/<project>/<name>.avif`
- Local originals: `Bilder/redesign-sources/` (never imported or delivered)

To verify locally:

```bash
npm run dev
# open /, /projekte and the three /projekte/... routes
```

To regenerate a derivative, run `sips` against the local original as documented
in `IMAGE_SOURCES.md`. Never move, rename, or delete the originals.

## 5. Pre-deployment checklist

Run from a clean, reviewed working tree.

### 5.1 Code checks

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
npm audit --omit=dev
```

Latest independent lead checks: `npm test` passes with **29 files / 281 tests**,
TypeScript and lint are clean, production dependencies report **0
vulnerabilities**, and the Next.js **16.4.6** build succeeds with **38 pages**. The
build emits a `pg` future SSL-mode configuration warning; current behavior is
verify-full, so this is a future dependency-configuration risk, not a current
failure. It is not a blocker for this package but must be tracked before a future
`pg` upgrade. See `QA_REPORT.md` for the full evidence table and the operational
launch-preparation notes.

### 5.1.1 Integration checks (test branch only)

```bash
# Database smoke test against the isolated test branch, never production.
NEON_SMOKE_TEST=1 npm run test:neon-db

# Browser end-to-end suite.
npm run test:e2e
```

- Run the database smoke test only against the isolated `migration-test` branch.
  Its `NEON_SMOKE_TEST=1` opt-in exists specifically to prevent accidental runs;
  never point `DATABASE_URL_UNPOOLED` at production for this check.
- Latest full browser run: **48 passed**, **1 skipped** because protected admin
  pages require persistent credentials that are not present. A separate
  authorized admin run passed **3/3**, and Axe reported **0 violations** on the
  homepage, login, and dashboard.
- Latest live checks: the Vercel-trusted durable IP limiter returned HTTP **429**
  after **21** rotating-username attempts, with a hashed IP bucket holding **21**
  requests; the published-image flow returned anonymous **200** while published
  and **401** immediately after unpublishing. All fixtures were cleaned up.
- Migrations `0001`, `0002`, and `0003` are applied on the test branch. Apply them
  with `npm run db:migrate` using the unpooled connection.

### 5.2 Asset checks

```bash
# Approved derivatives are tracked and public.
git ls-files public/images/redesign

# Source originals and obsolete prototype copies must stay untracked.
test -z "$(git ls-files Bilder public/prototype-assets)"

# Review tracked changes.
git status --short
git diff --cached --name-only
```

Also verify:

- `Bilder/` and `public/prototype-assets/` are ignored.
- `lib/projectAssets.ts` references only `/images/redesign/.../*.avif`.
- every referenced derivative exists, has an AVIF file header, and keeps its
  aspect ratio;
- every published derivative is marked approved in `IMAGE_SOURCES.md`;
- no WOGENAU visualisation is published as current photography;
- no disputed apartment total is published.

### 5.3 Environment checks

- No redesign feature flag is required or read.
- Vercel production does not need `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS`.
- A build succeeds without `public/prototype-assets/`.

### 5.4 Content checks

- Sheridan Park & Junia: no definitive 32/33 count.
- No combined 133/134/260 apartment headline.
- wagnisSHARE: 46 apartments / 3 houses only if current verification is retained.
- WOGENAU: 55 apartments / >300 m² / summer 2026 only if current verification is
  retained.
- `drone-0015` is not used as an equal all-three-project title image.

## 6. Deployment and rollback

### Current state

- The existing Vercel production deployment is **not** switched to Neon.
- Supabase is intentionally decommissioned and contains no relevant data; no
  data, identity, or storage transfer is required or expected, and none was
  performed.
- No real production records were migrated, and none were required.
- Neon is verified on the isolated `migration-test` branch only. Treat a
  production switch as a separate, explicitly approved change.
- Before production use, Neon admin accounts/role profiles and any desired initial
  content must be provisioned explicitly. This is operational setup, not a
  Supabase migration.
- The cutover is blocked only by the explicit approval/config switch, provisioning
  of real Neon admin accounts with matching `public.user_profiles`
  role/community rows, and normal launch validation; source data and image rights
  are not blockers. The project photography was approved by the client on
  2026-12-03.
- Migrations `0001`, `0002`, and `0003` are applied on the test branch; `0003`
  adds the `TEXT` auth-principal columns and the hash-keyed durable rate-limit
  table.
- Correction cycle 2 fixed resident relative image-URL validation and bounded
  cleanup of expired rate-limit buckets. The final independent review returned
  **APPROVED** with no remaining BLOCKER or MAJOR finding.

### Neon deployment path

1. Link and check out the intended Neon branch; keep `migration-test` non-default
   so the 7-day TTL applies to temporary branches.
2. Apply migrations with `npm run db:migrate` using `DATABASE_URL_UNPOOLED`. Never
   run the opt-in `test:neon-db` smoke test against production.
3. Verify Neon Auth, the private `uploads` bucket, and the S3 endpoint.
4. Set the Neon server/public variables in Vercel and remove all Supabase
   variables.
5. Confirm no redesign feature flag is configured; none is required.
6. Create authorized Neon admin identities and insert/verify least-privilege
   role and community rows in `public.user_profiles`; never reuse test fixtures or
   test accounts.
7. Test admin login and community/project isolation.
8. Build locally or let Vercel build, then smoke-test public routes, resident
   login, admin login, and one read/write flow per role.
9. Confirm the project pages serve the tracked `/images/redesign/` derivatives and
   no `/prototype-assets/` URL resolves on the public deployment.

### Rollback

- Revert the deployment to the last known-good Vercel commit; the current
  production remains available until an explicit switch.
- If a prototype reference leaked, revert the code and redeploy.
- If an unapproved image was committed, treat it as a release incident: remove it
  from the working tree and history as advised by the rights holder and legal
  owner; rotate any exposed secrets; document the incident. The current approved
  set is recorded in `IMAGE_SOURCES.md`.
- Database rollback is a separate Neon branch/restore decision. Do not assume the
  application rollback also reverts Postgres changes.
- There is no source-data migration: Supabase is intentionally decommissioned and
  contains no relevant data, so no legacy data transfer exists or is needed.

## 7. Residual risks

| Risk | Impact | Mitigation |
|---|---|---|
| Legacy `public/prototype-assets/` referenced again | Obsolete local files leak into a build | Keep the path ignored; tests reject prototype paths; no runtime flag exists |
| Force-added source original | Public disclosure of the local source archive | Ignore rules, review, incident process |
| Wrong or upscaled derivative | Poor quality or misleading image | AVIF checks and missing-asset test; regenerate from the best original with `sips` |
| Security review | Residual risk reaches release | Final independent verdict is **APPROVED**; retain the documented release gates for explicit production approval/config switch, real Neon admin account and `public.user_profiles` role/community provisioning, and launch validation |
| Neon admin/role provisioning | Admin access missing at launch | Provision Neon admin accounts and `user_profiles` roles explicitly before production use; operational setup, not a Supabase migration |
| `pg` future SSL-mode configuration | Future dependency upgrade could change SSL verification | Current behavior is verify-full; track the upstream deprecation and pin/verify the config before upgrading |
| No CI | Leaks or regressions reach production | Add a minimal GitHub Actions workflow after redesign work stabilizes |
| Legacy `public/images/` tree | Existing legal exposure outside this package | Separate rights audit; do not expand the set |
| Concurrent uncommitted redesign work | Unverified deployment | Review and validate the integrated tree before merge |

## 8. Recommended CI follow-up

No workflow exists today. Add a minimal GitHub Actions job that runs:

```bash
npm ci
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Add an asset guard that fails if any path under `public/prototype-assets/` or
`Bilder/` is tracked, and verify that every published project asset is present:

```bash
test -z "$(git ls-files public/prototype-assets Bilder)"
test -n "$(git ls-files public/images/redesign)"
```

Do not add image binaries to CI artifacts or deploy outputs.
