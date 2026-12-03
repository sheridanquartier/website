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

Redesign prototype flag:

| Variable | Default | Public deployment |
|---|---|---|
| `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS` | unset/false | Must remain unset or `false` |

The flag is inlined at build time because it uses the `NEXT_PUBLIC_` prefix.
Changing it requires a new build. It is not a runtime secret and must never be used
as an access-control mechanism.

`.env.local.example` contains a commented example:

```env
# NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS=true
```

## 3. Asset deployment policy

1. Source originals stay in `Bilder/redesign-sources/`; `Bilder/` is git-ignored.
2. Local prototype copies stay in `public/prototype-assets/`; that path is
   git-ignored.
3. No redesign image binary may be committed. A public clone or Vercel build must
   not receive these files from git.
4. The preparation script is local tooling. Do not run it as part of a build or
   deploy pipeline.
5. Never use `git add -f` on an ignored image path.
6. All manifest assets are rights-unresolved until written clearance is recorded in
   `IMAGE_SOURCES.md`.

The pre-existing `public/images/` tree contains legacy tracked images. It is outside
this redesign manifest; do not add new rights-unresolved images there.

## 4. Local prototype procedure

```bash
# 1. Inspect the planned copy; writes nothing
node scripts/prepare-redesign-assets.mjs --dry-run

# 2. Create ignored local copies
node scripts/prepare-redesign-assets.mjs

# 3. Add only to .env.local
NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS=true

# 4. Run locally
npm run dev
```

To refresh intentionally changed local copies:

```bash
node scripts/prepare-redesign-assets.mjs --force
```

The script:

- fails clearly when `Bilder/redesign-sources/` is missing or empty;
- copies, never moves or deletes source files;
- skips symlinks and `.DS_Store`;
- leaves existing target files untouched by default;
- reports conflicts and requires `--force` to overwrite generated copies;
- writes only under `public/prototype-assets/`.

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

Latest independent lead checks: `npm test` passes with **27 files / 256 tests**,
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
# Must return no tracked prototype assets.
git ls-files public/prototype-assets

# Must not show ignored image contents as staged changes.
git status --short

# Review tracked new image files; only cleared derivatives may be added.
git diff --cached --name-only
```

Also verify:

- `Bilder/` is ignored.
- `public/prototype-assets/` is ignored.
- no prototype image is referenced by a public-safe route;
- every image used publicly has a clearance record and correct credit;
- WOGENAU visualisations are labelled;
- no disputed apartment total is published.

### 5.3 Flag checks

- Vercel production environment does **not** define
  `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS`.
- If it is defined, its value is `false`.
- A build with the flag unset succeeds and does not depend on
  `public/prototype-assets/`.
- No preview deployment is publicly reachable while the flag is `true`.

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
- The cutover is blocked only by explicit approval/config switch, provisioning of
  real Neon admin accounts with matching `public.user_profiles` role/community
  rows, image-rights clearance, and normal launch validation; source data is not
  a factor.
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
5. Confirm the production flag is unset/false.
6. Create authorized Neon admin identities and insert/verify least-privilege
   role and community rows in `public.user_profiles`; never reuse test fixtures or
   test accounts.
7. Test admin login and community/project isolation.
8. Build locally or let Vercel build, then smoke-test public routes, resident
   login, admin login, and one read/write flow per role.
9. Confirm no prototype asset URL resolves on the public deployment.

### Rollback

- Revert the deployment to the last known-good Vercel commit; the current
  production remains available until an explicit switch.
- If a prototype reference leaked, revert the code and ensure the flag is false,
  then redeploy.
- If a rights-unresolved image was committed, treat it as a release incident:
  remove it from the working tree and history as advised by the rights holder and
  legal owner; rotate any exposed secrets; document the incident.
- Database rollback is a separate Neon branch/restore decision. Do not assume the
  application rollback also reverts Postgres changes.
- There is no source-data migration: Supabase is intentionally decommissioned and
  contains no relevant data, so no legacy data transfer exists or is needed.

## 7. Residual risks

| Risk | Impact | Mitigation |
|---|---|---|
| `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS=true` in production | Prototype references ship in the public build | Flag check in release checklist |
| Force-added image | Public, irreversible disclosure in git history | Ignore rules, review, incident process |
| Build machine has local `Bilder/` | Accidental copy into a tracked path | Script writes only to ignored target; no build integration |
| Security review | Residual risk reaches release | Final independent verdict is **APPROVED**; retain the documented release gates for explicit production approval/config switch, real Neon admin account and `public.user_profiles` role/community provisioning, image-rights clearance, and launch validation |
| Neon admin/role provisioning | Admin access missing at launch | Provision Neon admin accounts and `user_profiles` roles explicitly before production use; operational setup, not a Supabase migration |
| `pg` future SSL-mode configuration | Future dependency upgrade could change SSL verification | Current behavior is verify-full; track the upstream deprecation and pin/verify the config before upgrading |
| No CI | Leaks or regressions reach production | Add a minimal GitHub Actions workflow after redesign work stabilizes |
| Legacy `public/images/` rights unknown | Existing legal exposure outside this package | Separate rights audit; do not expand the set |
| Concurrent uncommitted redesign work | Unverified deployment | Review and validate the integrated tree before merge |
| Vercel setting changed outside the repo | Flag unexpectedly enabled | Verify the dashboard setting before each release |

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
`Bilder/` is tracked:

```bash
test -z "$(git ls-files public/prototype-assets Bilder)"
```

Do not add image binaries to CI artifacts or deploy outputs.
