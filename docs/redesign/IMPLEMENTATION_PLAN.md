# Redesign Implementation Plan

Status: planning baseline
Audit baseline: `a716edd` (`origin/main`)
Production site: <https://sheridanquartier.vercel.app>

Status update 2026-12-03: the client approved the project photography for public
use. The pre-approval licensing gate, the local prototype flag, and the local
prototype procedure below are superseded. Current status and the published
derivative mapping are in `IMAGE_SOURCES.md` and `DEPLOYMENT_NOTES.md`.

Post-migration note (December 2026): the application code now targets Neon
PostgreSQL, Neon Managed Auth, and a private S3-compatible Neon bucket. The
production Vercel deployment is still the pre-migration deployment and is not
switched to Neon. Supabase is intentionally decommissioned and contains no
relevant data, so no legacy data, identity, or storage transfer is required. See
`QA_REPORT.md` for verified state and operational launch-preparation notes.

## 1. Goal

Redesign the public-facing experience and the resident/admin surfaces with a calm,
editorial, native-app-quality system while preserving existing routes, roles, data,
and security behavior.

The redesign records the asset position explicitly: the client approved the
photography on 2026-12-03; optimized AVIF derivatives are tracked and public,
while source originals stay local and ignored.

## 2. Non-goals

- No public release of source originals or unresolved third-party material.
- No change to authentication, authorization, RLS, or API contracts unless a
  separate security review explicitly approves it.
- No production data changes or destructive operations.
- No new dependency upgrade as part of this plan unless bundled and validated as
  its own change.
- No rewrite of the data model.

## 3. Guardrails

1. **Approved assets only.** Publish only the derivatives recorded as approved in
   `IMAGE_SOURCES.md`, with the recorded attribution.
2. **Source originals stay ignored.** Only optimized derivatives under
   `public/images/redesign/` are tracked; never `git add -f` `Bilder/` or the
   obsolete `public/prototype-assets/`.
3. **No redesign feature flag.** `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS` is
   obsolete; no redesign-specific environment variable is required.
4. **Triptych fallback.** There is no verified equal all-three-project hero image.
   `drone-0015` shows wagnisSHARE prominently and is not a neutral title image.
   Use a three-project triptych/card treatment for the quartier-level hero.
5. **Content policy avoids disputed counts.** Do not publish a definitive Sheridan
   apartment count or a combined total. See section 6.
6. **Small, reversible changes.** Keep public routes and existing content behavior
   intact unless a change is explicitly part of the redesign.

## 4. Workstreams

### Phase 0 — Licensing and provenance gate

Deliverables:

- `IMAGE_SOURCES.md` manifest with project, local filename, known source/URL,
  known creator/credit, motif, proven dates only, dimensions, intended use,
  licence status, and release status.
- Approval record per asset/use (client approval dated 2026-12-03).
- Removal or replacement of any local-only asset that is not approved.

Acceptance criteria:

- Every asset used in a public build has approved status and recorded attribution.
- No unapproved source original appears in a public route, public build, or
  tracked file.
- Credit/approval text is updated before publication if required.

### Phase 1 — Baseline and local tooling

Deliverables:

- Baseline validation on clean `main`: tests, lint, TypeScript, build.
- The legacy `scripts/prepare-redesign-assets.mjs` helper has been removed and
  is not part of the runtime or deploy pipeline.
- `.gitignore` entries for `Bilder/` and the obsolete `public/prototype-assets/`.
- `.env.local.example` contains no redesign feature flag.

Acceptance criteria:

- The legacy script still never moves or deletes sources.
- Missing source directory fails with a clear error and non-zero exit.
- `git status` shows no source originals or prototype copies as tracked changes.

### Phase 2 — Design system foundation

Deliverables:

- Token and component implementation matching `DESIGN_SYSTEM.md`.
- Shared primitives for buttons, cards, sections, badges, and media frames.
- Responsive behavior for desktop editorial layout and mobile app shell.

Acceptance criteria:

- No hard-coded project colours that bypass the documented tokens without a
  documented exception.
- Keyboard focus, touch targets, reduced motion, and contrast pass review.
- Public and internal surfaces share the same visual language without breaking
  role-specific navigation.

### Phase 3 — Public pages

Scope:

- `/`
- `/projekte/sheridan-junia`
- `/projekte/wagnisshare`
- `/projekte/wogenau`
- `/neuigkeiten`
- `/neuigkeiten/[slug]`
- `/quartier`
- `/login`
- `/impressum`
- `/datenschutz`

Delivery notes:

- Home uses a three-project triptych or equal project cards for quartier-level
  imagery.
- Project pages prefer a clear hero, facts, highlights, gallery, and official
  website link.
- WOGENAU must label current construction/occupied-building photos honestly. A
  visualization may be shown only with a visible “Visualisierung” label.
- `drone-0015` may be used as supporting aerial context for wagnisSHARE, not as an
  all-three-project title image.

Acceptance criteria:

- All links, metadata, and existing public data reads still work.
- Mobile and desktop render without horizontal overflow.
- Public build works without any redesign flag and serves the tracked
  `/images/redesign/` derivatives.
- No unapproved image is referenced in a public build.

### Phase 4 — Resident area

Scope:

- `/intern/dashboard`
- `/intern/schwarzes-brett`
- `/intern/skills`
- `/intern/verleihpool`
- `/intern/kalender`
- `/intern/raumbuchungen`
- `/intern/raumbuchungen/gaesteappartement`
- `/intern/raumbuchungen/gemeinschaftsraum`
- Redirects: `/intern/tauschboerse`

Acceptance criteria:

- Existing session guard and ownership checks are unchanged.
- Create/edit/delete and upload flows continue to work.
- Mobile tab bar, safe areas, loading, empty, and error states are covered.
- No unapproved or local-only source asset is introduced into resident flows.

### Phase 5 — Admin area

Scope:

- `/admin/dashboard`
- `/admin/blog`
- `/admin/kalender`
- `/admin/schwarzes-brett`
- `/admin/skills`
- `/admin/verleihpool`
- Redirect: `/admin/tauschboerse`

Acceptance criteria:

- Neon Auth guard and profile-based community scoping are unchanged.
- A valid Neon session alone never grants admin rights; `user_profiles.role` and
  `user_profiles.community` remain the only authorization source.
- Community admins cannot see or mutate another community’s content.
- Superadmin filtering remains available where implemented.
- Form validation, loading, destructive actions, and private image upload are
  tested.

### Phase 6 — Content, QA, and deployment

Deliverables:

- Content pass with verified facts and no disputed counts.
- Cross-browser/responsive checks.
- PWA checks for manifest, icons, service worker, and install behavior.
- Deployment checklist and rollback note.

Acceptance criteria:

- `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass.
- Public deployment needs no redesign feature flag.
- `git ls-files Bilder public/prototype-assets` is empty.
- Only approved derivatives tracked under `public/images/redesign/` are present in
  the public build.

## 5. Asset handling procedure

Current procedure:

- Published path: `public/images/redesign/<project>/<name>.avif`
- Local originals: `Bilder/redesign-sources/` (never imported or delivered)
- `lib/projectAssets.ts` reads the published paths unconditionally.

Local preview:

```bash
npm run dev
```

Rules:

- Generate derivatives with `sips` from the local originals, preserving aspect
  ratio and avoiding upscaling.
- Never move, rename, or delete source originals.
- Do not commit source originals or the obsolete `public/prototype-assets/` tree.
- Public builds use only the tracked, approved derivatives.

Publication path for an approved image:

1. Use the client approval recorded in `IMAGE_SOURCES.md`.
2. Record source, attribution, motif, dimensions, and use in the manifest.
3. Produce an optimized AVIF derivative with `sips`, quality ~65–75.
4. Add only the approved derivative under `public/images/redesign/`.
5. Re-run tests and the build; no feature flag is involved.

## 6. Content policy

Verified statements that may be used:

- wagnisSHARE: 46 apartments, 3 houses; official material states occupancy in
  April 2026. Re-verify current status before publication.
- WOGENAU: 55 apartments, more than 300 m² of community space; official material
  states completion in summer 2026. Re-verify current status before publication.
- WOGENAU current photos show a completing/occupied building. They are not the
  older visualization.
- Sheridan Park & Junia: three houses. The unit count is disputed between 32
  (Lattke page) and 33 (official project site).

Do not state:

- A definitive Sheridan unit count.
- A combined “133”, “134”, or “260 apartments” total.
- That `drone-0015` is an equal all-three-project title image.
- That WOGENAU current photos are visualizations.
- That the client approval is a broader legal licence or a specific creator credit
  beyond what `IMAGE_SOURCES.md` records.

Preferred phrasing:

- “Drei Gemeinschaften, ein Quartier.”
- “Mehr als 30 Wohnungen” only if the client explicitly accepts that wording;
  otherwise omit the count.
- Use project-specific verified counts only where they are not disputed.

## 7. Test plan

| Area | Check |
|---|---|
| Baseline | `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` |
| Tooling | Script dry run; missing-source failure; copy/refresh behavior |
| Public | All public routes, links, metadata, mobile/desktop |
| Auth | Resident login/logout; admin login/logout; redirects |
| Authorization | Community admin isolation; superadmin visibility |
| Resident CRUD | Board, skills, lending pool, calendar, uploads |
| Admin CRUD | Blog, events, board, skills, lending pool |
| Assets | No redesign flag is read; no source originals/prototype copies are tracked; all referenced derivatives exist |
| Accessibility | Focus, labels, contrast, reduced motion, touch targets |
| PWA | Manifest, icons, service worker, standalone display |

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Source original leaks into git | Ignore `Bilder/` and `public/prototype-assets/`; check `git ls-files` before merge |
| Unapproved or wrong derivative published | Keep the manifest and `lib/projectAssets.ts` in sync; missing-asset tests |
| Disputed unit count published | Content policy; avoid combined totals |
| WOGENAU visualisation mistaken for current state | Label visualisations; prefer current photos with honest captions |
| No CI catches regressions | Add minimal GitHub Actions after redesign work stabilizes |
| Concurrent uncommitted work conflicts | Rebase/review separately; do not stage unrelated files |
| Neon admin/role provisioning | Provision Neon admin accounts and `user_profiles` roles explicitly before production use; operational setup, not a Supabase migration |
| Supabase legacy data | Supabase is intentionally decommissioned and contains no relevant data; no data/identity/storage transfer is required or expected |
| Production Vercel still on old stack | Treat the Neon switch as a separate release blocked only by explicit approval/config switch, real Neon admin account and `public.user_profiles` role/community provisioning, and launch validation. Image rights are approved (2026-12-03). |

## 9. Definition of done

- Documentation set is present and internally consistent.
- Legacy local prototype tooling is not part of the runtime; source originals stay
  ignored.
- Only approved AVIF derivatives under `public/images/redesign/` are tracked.
- The public deployment builds without any redesign feature flag.
- Every publicly used image has recorded approval and attribution.
- Baseline and post-change checks pass.
