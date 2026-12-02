# Design System — Sheridan Quartier

Status: baseline tokens plus redesign rules  
Source of truth: `app/globals.css`, `tailwind.config.ts`, and the existing components  
Audit baseline: `a716edd`

## 1. Design intent

The interface should feel like a calm neighbourhood platform, not an administrative
tool. It combines:

- an editorial desktop layer: generous whitespace, serif headlines, warm paper
  surfaces, and large project imagery;
- a native-app mobile layer: system fonts, grouped surfaces, a fixed header, a
  bottom tab bar, and safe-area-aware spacing;
- one shared visual language across public, resident, and admin surfaces.

Tone: quiet, factual, neighbourly. Avoid marketing superlatives, alarm colours, and
dense dashboard chrome.

## 2. Colour tokens

### 2.1 Core palette

From `app/globals.css`:

| Token | Value | Use |
|---|---|---|
| `--page-bg` | `#edf3ec` | Page background base |
| `--surface` | `#fbf8f1` | Warm card/section surface |
| `--surface-alt` | `#f4efe3` | Alternate warm surface |
| `--surface-deep` | `#1f4d43` | Deep green panels |
| `--ink` | `#1d241f` | Primary text |
| `--muted` | `#627067` | Secondary text |
| `--accent` | `#c56842` | Warm clay accent |
| `--accent-soft` | `#dda869` | Soft sand accent |
| `--line` | `rgba(36, 70, 57, 0.12)` | Borders and dividers |
| `--shadow-soft` | `0 24px 56px rgba(31, 77, 67, 0.08)` | Large soft elevation |

### 2.2 Mobile app palette

| Token | Value | Use |
|---|---|---|
| `--app-ios-bg` | `#f2f2f7` | Mobile app background |
| `--app-ios-surface` | `rgba(255, 255, 255, 0.94)` | Grouped surfaces |
| `--app-ios-ink` | `#1c1c1e` | Mobile primary text |
| `--app-ios-muted` | `#636366` | Mobile secondary text |
| `--app-ios-tertiary` | `#8e8e93` | Tertiary labels |
| `--app-ios-line` | `rgba(60, 60, 67, 0.16)` | Mobile separators |
| `--app-ios-accent` | `#176b52` | Primary action green |
| `--app-ios-accent-soft` | `#e5f1ed` | Accent background |
| `--app-ios-danger` | `#ff3b30` | Destructive actions |

### 2.3 Project identity colours

`lib/constants.ts` assigns each community a Tailwind class family. The map legend
uses a separate palette, so the two must be reconciled before treating project
colours as a single canonical brand token.

| Community | Tailwind token | Tailwind value | Map-legend value |
|---|---|---|---|
| Sheridan Park & Junia | `sheridan-blue` | `#2563EB` | `#2f6fd6` |
| wagnisSHARE | `wagnis-orange` | `#EA580C` | `#d34a42` |
| WOGENAU | `wogenau-green` | `#16A34A` | `#3a8b55` |

Redesign rule: project colours should identify, not dominate. Use them for badges,
small markers, and thin accents. Do not use them as full-page backgrounds or as the
only signal of project identity.

## 3. Typography

### 3.1 Families

| Role | Family | Notes |
|---|---|---|
| Display | Cormorant Garamond via `next/font` | Desktop headlines and article headings |
| Body | Manrope via `next/font` | UI and long-form body copy |
| Mobile system | `-apple-system`, `BlinkMacSystemFont`, “SF Pro Text”, “Helvetica Neue” | Native app-like mobile surfaces |

Fallbacks are defined in `--display-font` and `--body-font`. Keep font loading in
the root layout; do not add competing font requests in individual components.

### 3.2 Scale

Baseline desktop:

- `h1`: 58 px / 0.98, semibold, balanced line breaks where used
- `h2`: 42 px / 1.02, semibold
- `h3`: 28 px / 1.08, semibold
- Body: 17 px / 1.78
- Section spacing: 96–128 px vertical

Baseline mobile:

- `h1`: 34–40 px / ~1.02
- `h2`: 29–32 px / ~1.08
- `h3`: ~23 px / 1.16
- Body: 15–16 px / ~1.7
- App section titles: 22 px / 1.12

Rules:

- Keep line lengths readable: roughly 55–70 characters for body copy.
- Use `text-wrap: balance` for large headlines where supported.
- Do not use all-caps for long labels; reserve uppercase for short eyebrows and
  metadata.
- Use tabular numerals for counts and dates where alignment matters.

## 4. Spacing, shape, and elevation

| Pattern | Baseline |
|---|---|
| Content width | `max-width: 1180px`, 20 px mobile / 28 px desktop padding |
| Section rhythm | `py-24` mobile / `py-32` desktop for desktop sections |
| Editorial panel | 24 px radius, translucent warm surface, 1 px line, soft shadow |
| Section shell | 28 px radius, translucent white, generous internal padding |
| Card | 22 px radius, white, 1 px line |
| Inputs | 14 px radius, minimum 48 px height |
| Buttons | Pill radius on desktop; 14 px radius on mobile |
| Mobile grouped list | 20 px radius, 0.5 px separators |
| Mobile hero | 318 px height, 24 px radius |

Rules:

- Do not nest more than two translucent surfaces; it reduces contrast.
- Prefer one border plus one soft shadow. Avoid heavy drop shadows.
- Keep radii consistent within a surface family: desktop editorial 24–34 px,
  mobile app 18–22 px.

## 5. Components

### 5.1 Shared components

| Component family | Responsibility |
|---|---|
| Navigation / MobileTabBar / MobileAppHeader | Primary orientation and auth-aware navigation |
| Footer | Legal and secondary links |
| CommunityBadge | Project identity chip |
| EventCard / PostCard / TradeCard / LendItemCard | Content previews |
| ProjectShowcasePage | Public project template |
| Modal | Focused create/edit flows |
| ImageUpload | Upload affordance and preview |
| AppEmptyState / AppListSkeleton | Loading and empty states |
| CalendarView | Event display with mobile list default |

### 5.2 Buttons

- Primary: `--app-ios-accent` background, white text.
- Secondary: translucent white, line border, accent text.
- Danger: `#b94135` background, white text.
- Minimum height: 50 px; mobile radius 14 px.
- Hover/active states must not rely on colour alone.

### 5.3 Cards and panels

- Public editorial panels carry the project's imagery and text.
- Mobile cards are white grouped surfaces with subtle separators.
- Interactive cards may translate up 1–2 px on desktop and scale down slightly on
  touch; respect reduced-motion preferences.

### 5.4 Media frames

- Use `next/image` with explicit dimensions or `fill` plus a sized parent.
- Hero media: 3:2 to 16:10 landscape where possible; mobile portrait crops must be
  checked against the subject.
- Gallery media: consistent aspect ratio per row; do not stretch.
- Use `object-cover` with a deliberate focal point; do not rely on centre crops for
  architecture photography with off-centre subjects.
- Every image needs a meaningful German `alt` text. Decorative images use empty
  alt text and `aria-hidden` where appropriate.

## 6. Layout and responsive behavior

| Breakpoint | Behavior |
|---|---|
| `< 768px` | Mobile app shell: system font, fixed header, bottom tabs, safe-area padding |
| `md` (≥768px) | Desktop editorial layout begins; mobile tab bar hidden |
| `lg` | Multi-column project and content layouts |
| `xl` | Wider hero and editorial grids |

Rules:

- Design mobile first for internal flows; table-like admin screens may use
  horizontal scroll or stacked cards.
- Keep touch targets at least 44×44 px; baseline buttons use 50 px height.
- Use `100svh` for full-height mobile surfaces to avoid browser-chrome jumps.
- Account for `env(safe-area-inset-*)` on fixed headers, tab bars, and bottom
  padding.
- Avoid horizontal overflow at 320 px width.

## 7. Motion and feedback

- Screen transitions: short fade/translate (about 300 ms) with
  `cubic-bezier(0.22, 1, 0.36, 1)`.
- Use motion to explain a state change, not as decoration.
- Disable non-essential animation under `prefers-reduced-motion: reduce`.
- Loading states use skeletons for lists and disabled/pending states for actions.
- Errors are inline and plain-language German; do not expose stack traces.

## 8. Accessibility

- Visible focus ring: 2 px offset ring in accent green at low opacity.
- Maintain text contrast on warm and translucent surfaces.
- Never use colour alone for project identity or form errors.
- Label every form control and associate errors with the field.
- Provide a logical heading order and landmark structure.
- Keep keyboard focus inside modals and restore it on close.
- Test at 200% zoom and with a screen reader for primary flows.
- Do not autoplay audio or video.

## 9. Imagery and content rules

- Rights-unresolved images are local prototype material only. See
  `IMAGE_SOURCES.md`.
- `drone-0015` is not an equal all-three-project title image. Use a triptych or
  three equal project cards at quartier level.
- WOGENAU current photos show a completing/occupied building; label them honestly
  and never present them as the visualisation.
- Visualisations must be labelled “Visualisierung”.
- Avoid a definitive Sheridan apartment count (32 vs 33) and any combined total.
- Use short German labels and sentence case. Prefer concrete nouns over abstract
  slogans.
- Credit photographers exactly as cleared; do not infer or invent credits.

## 10. Implementation notes

- Keep tokens in `app/globals.css` and Tailwind theme values in
  `tailwind.config.ts` aligned.
- Prefer shared primitives over duplicating long class strings.
- Preserve server-components-first data loading; add client components only for
  interaction.
- Do not introduce a second design system or a conflicting icon library.
- Any new component must document its states: default, hover, focus, active,
  disabled, loading, empty, and error.
