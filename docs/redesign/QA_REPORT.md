# Neon Migration QA Report

Status: correction cycle 2 applied and integrated verification passes on the test branch; the final independent security re-review is still pending; source-data/identity cutover and the production switch remain blocked  
Date: 2026-12-02  
Scope: Supabase-to-Neon cleanup, security corrections from review cycles 1 and 2, and integrated verification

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

The legacy `supabase/` SQL directory was deleted. Runtime is Neon-only. The only
Supabase package in the lockfile is the nested `@supabase/auth-js` inside
`@neon/auth`, which is transitive auth-js internals and intentionally not removed.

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
| `npm test` | **27 files / 256 tests passed**. |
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
- A final security re-review has **not** been recorded yet. Do not claim final
  approval.

## 7. Source-data, identity, and public-cutover blockers

The code migration is verified, but the data/identity migration and the public
Vercel cutover are not:

- The Supabase source host is **DNS-unreachable**.
- Supabase password hashes **cannot be transferred** to Neon Managed Auth.
- No real source rows, users, password hashes, or storage objects were migrated.
- No production replacement accounts or passwords were created.
- Existing storage objects require a separate, approved asset transfer; the code
  migration does not copy binaries.
- The existing Vercel production deployment is **not switched** to Neon, and no
  production Vercel environment switch or deployment was performed.

This is a hard release/cutover blocker. Any future cutover must be treated as a
separate migration and release with an explicitly approved identity process,
verified source access, and a data/asset transfer plan.

## 8. Residual risks

| Risk | Status / mitigation |
|---|---|
| Supabase source data unavailable | Blocked; source host DNS-unreachable. Plan a separate approved transfer. |
| Password hashes cannot move providers | Blocked; create Neon identities through a separate approved process. |
| Security review not finally approved | Cycle-1 and cycle-2 corrections are applied; a final re-review is still pending. |
| `pg` future SSL-mode configuration | Current behavior is verify-full; track the upstream config change before a future `pg` upgrade. |
| Production Vercel still on old stack | Accepted for this package; switch only after explicit approval. |
| Historical Supabase comments remain | Historical comments only; no runtime imports, dependencies, or env reads. |
| Rights-unresolved redesign images | Public deployment remains blocked until written clearance; the prototype flag stays unset/false. |
| Local `.env.local` still has legacy keys | Ignored local file; do not copy to Vercel or examples; runtime no longer reads them. |
| Transitive `@supabase/auth-js` under `@neon/auth` | Accepted SDK internals; not a direct dependency. |

## 9. Release position

- Code checks pass for correction cycle 2.
- Neon is verified on the isolated `migration-test` branch.
- Production is not switched, and no production environment or deployment was changed.
- The Supabase source-data, password, and identity migration remains blocked.
- The public Vercel cutover remains blocked until it is explicitly approved.
- No image rights clearance or publication was performed.
- A final independent security re-review is still pending; this report does not
  claim final approval.
- No commit or push was performed as part of this report.
