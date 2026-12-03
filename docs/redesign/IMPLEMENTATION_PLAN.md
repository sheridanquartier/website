# Redesign Implementation Plan

Status: planning baseline
Audit baseline: `a716edd` (`origin/main`)
Production site: <https://sheridanquartier.vercel.app>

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

The redesign must also make the asset/licensing position explicit: rights-unresolved
images are local-prototype material only and must never be committed or deployed.

## 2. Non-goals

- No public release of rights-unresolved images.
- No change to authentication, authorization, RLS, or API contracts unless a
  separate security review explicitly approves it.
- No production data changes or destructive operations.
- No new dependency upgrade as part of this plan unless bundled and validated as
  its own change.
- No rewrite of the data model.

## 3. Guardrails

1. **Licensing gate first.** A project image is publishable only after written
   permission covers the intended public web use, term, territory, credit, and
   modification/cropping. Until then its status is “not cleared”.
2. **No tracked redesign binaries.** Source originals stay in ignored
   `Bilder/redesign-sources/`; local copies stay in ignored
   `public/prototype-assets/`. No `git add -f`.
3. **Flag default false.** `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS` is unset/false by
   default. A public deployment must never be built with it set to `true`.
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
- Written clearance tracker per asset/use.
- Removal or replacement of any asset that cannot be cleared.

Acceptance criteria:

- Every asset used in a public build has “cleared” status and a recorded credit.
- No asset with “not cleared” status appears in a public route, public build, or
  tracked file.
- The legal/credits text is updated before publication if required by the licence.

### Phase 1 — Baseline and local tooling

Deliverables:

- Baseline validation on clean `main`: tests, lint, TypeScript, build.
- `scripts/prepare-redesign-assets.mjs` with safe copy and `--dry-run`.
- `.gitignore` entries for `Bilder/` and `public/prototype-assets/`.
- Commented env example for the local prototype flag.

Acceptance criteria:

- `node scripts/prepare-redesign-assets.mjs --dry-run` lists the 31 source files and
  writes nothing.
- Missing source directory fails with a clear error and non-zero exit.
- Running the script copies only into `public/prototype-assets/`, never moves or
  deletes sources.
- `git status` shows no prototype image files as untracked changes.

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
- Public build works with the prototype flag false and with no prototype assets
  present.
- No rights-unresolved image is referenced in a public build.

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
- No public or prototype-only asset is introduced into resident flows without
  clearance.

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
- Public deployment is built with the prototype flag unset/false.
- `git ls-files public/prototype-assets` is empty.
- Rights-cleared assets only are present in the public build.

## 5. Asset handling procedure

Local preview:

```bash
# inspect planned copy
node scripts/prepare-redesign-assets.mjs --dry-run

# copy into ignored public/prototype-assets/
node scripts/prepare-redesign-assets.mjs

# local .env.local only
NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS=true

npm run dev
```

Rules:

- The script source is `Bilder/redesign-sources/`; the target is
  `public/prototype-assets/`.
- The script never moves or deletes source files.
- Existing target files are preserved by default; `--force` is an explicit refresh
  of generated copies.
- Missing or empty source directories fail clearly.
- Prototype assets must not be copied into `public/images/` or any tracked path.
- Public-safe builds must use the non-prototype path and the triptych fallback.

Publication path for an approved image:

1. Obtain written clearance for the exact use.
2. Record the clearance in the manifest and the credits/legal text.
3. Produce an optimized derivative with a documented crop.
4. Add only the approved derivative to the intended tracked/public location.
5. Re-run the build and verify the flag is false.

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
- That any listed image is licensed, cleared, or free to use.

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
| Assets | Flag false build has no prototype references; no tracked prototype files |
| Accessibility | Focus, labels, contrast, reduced motion, touch targets |
| PWA | Manifest, icons, service worker, standalone display |

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Rights-unresolved image leaks into git | Ignore `Bilder/` and `public/prototype-assets/`; check `git ls-files` before merge |
| Production build enables prototype flag | Deployment checklist; flag unset/false; verify built output |
| Disputed unit count published | Content policy; avoid combined totals |
| WOGENAU visualisation mistaken for current state | Label visualisations; prefer current photos with honest captions |
| No CI catches regressions | Add minimal GitHub Actions after redesign work stabilizes |
| Concurrent uncommitted work conflicts | Rebase/review separately; do not stage unrelated files |
| Neon admin/role provisioning | Provision Neon admin accounts and `user_profiles` roles explicitly before production use; operational setup, not a Supabase migration |
| Supabase legacy data | Supabase is intentionally decommissioned and contains no relevant data; no data/identity/storage transfer is required or expected |
| Production Vercel still on old stack | Treat the Neon switch as a separate release blocked only by explicit approval/config switch, real Neon admin account and `public.user_profiles` role/community provisioning, image-rights clearance, and launch validation |

## 9. Definition of done

- Documentation set is present and internally consistent.
- Local prototype script works with `--dry-run` and fails clearly without sources.
- No redesign image binary is tracked.
- The public deployment remains buildable with the flag false.
- Every publicly used image has recorded written clearance and credit.
- Baseline and post-change checks pass.
