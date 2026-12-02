# Image Sources and Rights Status

Status: rights-unresolved asset manifest  
Manifest date: 2026-12-02  
Source directory: `Bilder/redesign-sources/` (git-ignored)  
Local prototype target: `public/prototype-assets/` (git-ignored)

## 1. Read this first

**Every asset in this manifest is rights-unresolved. None is cleared for
publication.** The repository is public and the production site is public. Do not
commit, deploy, hotlink, or publish these images until written permission for the
specific use has been obtained and recorded.

This manifest contains **31 local files**. No redesign image binary is tracked by
git. All 31 files exist only in the ignored local source directory in this
checkout. The pre-existing `public/images/` tree is legacy content, is outside this
manifest, and must not be used as precedent for adding redesign images.

Status values:

- **Licence:** “Not cleared” means no usable public licence or written permission is
  recorded in this repository.
- **Release:** “Blocked” means local prototype only; not for commit or deployment.

Dimensions below were verified locally with `sips`. EXIF fields were read with
`exiftool` and `sips`. Dates are listed only when the file metadata proves them;
otherwise the date is left unknown.

## 2. Local prototype workflow

```bash
# inspect without writing
node scripts/prepare-redesign-assets.mjs --dry-run

# create ignored local copies
node scripts/prepare-redesign-assets.mjs

# .env.local only, never in a public deployment
NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS=true
```

The helper copies from `Bilder/redesign-sources/` to
`public/prototype-assets/`, never moves or deletes sources, and preserves existing
target files unless `--force` is passed. See `DEPLOYMENT_NOTES.md`.

## 3. Asset manifest

### 3.1 Sheridan Park & Junia

Source context: Lattke-associated architecture images. Individual asset URLs were
not recorded in this package; add them to the source record before publication.

| Local file | Original URL / source | Creator / credit | Motif | Date | Dimensions | Intended use | Licence | Release |
|---|---|---|---|---|---|---|---|---|
| `sheridan-junia/lattke-bild-1.jpg` | Not recorded; Lattke project source page | EXIF copyright: © Eckhart Matthaeus / www.em-foto.de / www.heli-works.de | Sheridan Park & Junia architectural/context photo; exact frame not documented | Unknown | 2400 × 1600 | Hero/card candidate | Not cleared | Blocked |
| `sheridan-junia/lattke-bild-2.jpg` | Not recorded; Lattke project source page | EXIF copyright: © Eckhart Matthaeus / www.em-foto.de / www.heli-works.de | Sheridan Park & Junia architectural/context photo; exact frame not documented | Unknown | 1200 × 1800 | Gallery candidate | Not cleared | Blocked |
| `sheridan-junia/lattke-bild-3.jpg` | Not recorded; Lattke project source page | EXIF copyright: © Eckhart Matthaeus / www.em-foto.de / www.heli-works.de | Sheridan Park & Junia architectural/context photo; exact frame not documented | Unknown | 1200 × 1800 | Gallery candidate | Not cleared | Blocked |
| `sheridan-junia/lattke-bild-4.jpg` | Not recorded; Lattke project source page | EXIF copyright: © Eckhart Matthaeus / www.em-foto.de / www.heli-works.de | Sheridan Park & Junia architectural/context photo; exact frame not documented | Unknown | 1200 × 1800 | Gallery candidate | Not cleared | Blocked |
| `sheridan-junia/lattke-bild-5.jpg` | Not recorded; Lattke project source page | EXIF copyright: © Eckhart Matthaeus / www.em-foto.de / www.heli-works.de | Sheridan Park & Junia architectural/context photo; exact frame not documented | Unknown | 1200 × 1800 | Gallery candidate | Not cleared | Blocked |
| `sheridan-junia/lattke-bild-6.jpg` | Not recorded; Lattke project source page | EXIF copyright: © Eckhart Matthaeus / www.em-foto.de / www.heli-works.de | Sheridan Park & Junia architectural/context photo; exact frame not documented | Unknown | 1200 × 1800 | Gallery candidate | Not cleared | Blocked |

Group notes:

- The Lattke page states 32 apartments; the official project site states 33. This
  conflict is unresolved. Do not use the images to imply a final unit count.
- The EXIF string uses the copyright holder/credit above; it does not by itself
  grant a publication licence.

### 3.2 wagnisSHARE

Source context: wagnisSHARE project/source set. Exact per-file source URLs were not
recorded in this package. The lead reports that source filenames credit Julia Knop
for most photos and binderholz for the IMG files. The sanitized local filenames no
longer carry those credits, so per-file attribution is not independently proven.

| Local file | Original URL / source | Creator / credit | Motif | Date | Dimensions | Intended use | Licence | Release |
|---|---|---|---|---|---|---|---|---|
| `wagnisshare/briefkaesten.webp` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Mailboxes | Unknown | 1982 × 1321 | Detail/gallery candidate | Not cleared | Blocked |
| `wagnisshare/drone-0009.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Aerial view; exact frame not documented | Unknown | 888 × 666 | Aerial gallery candidate | Not cleared | Blocked |
| `wagnisshare/drone-0015.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Aerial view showing wagnisSHARE prominently and the surrounding park; not an equal all-three-project title image | Unknown | 1808 × 1356 | Supporting aerial context only; not a quartier title image | Not cleared | Blocked |
| `wagnisshare/drone-0022.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Aerial view; exact frame not documented | Unknown | 896 × 1195 | Aerial gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc3592-a.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Same motif as `dsc3592-b`; a/b are resolution variants, not byte duplicates | Unknown | 888 × 666 | Gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc3592-b.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Same motif as `dsc3592-a`; lower-resolution variant | Unknown | 896 × 598 | Alternate gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc3683.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Project photo; exact frame not documented | Unknown | 888 × 666 | Gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc4607.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Project photo; exact frame not documented | Unknown | 896 × 598 | Gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc5015.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Project photo; exact frame not documented | Unknown | 2718 × 1812 | Gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc5154.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Project photo; exact frame not documented | Unknown | 896 × 1344 | Gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc5503.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Project photo; exact frame not documented | Unknown | 2718 × 1812 | Gallery candidate | Not cleared | Blocked |
| `wagnisshare/dsc6014-a.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Same motif as `dsc6014-b`; a is the higher-resolution variant | Unknown | 2718 × 1812 | Hero/card candidate | Not cleared | Blocked |
| `wagnisshare/dsc6014-b.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Same motif as `dsc6014-a`; b is the lower-resolution variant; not a byte duplicate | Unknown | 896 × 598 | Alternate card/gallery candidate | Not cleared | Blocked |
| `wagnisshare/einweihung.jpg` | Not recorded; wagnisSHARE source set | Not embedded; source set credit: Julia Knop for most (per-file not proven) | Inauguration/event photo (from filename) | Unknown | 3509 × 2480 | Event/gallery candidate | Not cleared | Blocked |
| `wagnisshare/img5120.jpg` | Not recorded; wagnisSHARE source set | binderholz (source credit) | Project photo; exact frame not documented | Unknown | 896 × 672 | Gallery candidate | Not cleared | Blocked |
| `wagnisshare/img5162.jpg` | Not recorded; wagnisSHARE source set | binderholz (source credit) | Project photo; exact frame not documented | Unknown | 896 × 1195 | Gallery candidate | Not cleared | Blocked |

Group notes:

- wagnis official material states 46 apartments, three houses, and occupancy in
  April 2026. Re-verify current status before publication.
- `drone-0015` must not be used as a neutral all-three-project title image. Prefer a
  three-project triptych or equal project cards.

### 3.3 WOGENAU

Source context: construction/visualisation images plus current photos derived from
the BGG current-photos page. The page credits Markus Lanz for photos 41–46. Exact
per-file BGG URLs were not mapped to the six local files in this package; see the
known BGG URL set in section 4.

| Local file | Original URL / source | Creator / credit | Motif | Date | Dimensions | Intended use | Licence | Release |
|---|---|---|---|---|---|---|---|---|
| `wogenau/baustelle-14.jpeg` | Not recorded; WOGENAU/BGG source set | EXIF Artist: Lukas Glatt | Construction site | Unknown | 2400 × 1694 | Construction-progress/gallery candidate | Not cleared | Blocked |
| `wogenau/baustelle-17.jpeg` | Not recorded; WOGENAU/BGG source set | EXIF Artist: Lukas Glatt | Construction site | Unknown | 1465 × 1321 | Construction-progress/gallery candidate | Not cleared | Blocked |
| `wogenau/visualisierung.jpg` | Not recorded; WOGENAU source set | Not recorded | Architectural visualisation | Unknown | 4500 × 3000 | Only with a visible “Visualisierung” label | Not cleared | Blocked |
| `wogenau/wogenau-current-01.jpg` | BGG current-photos page; exact mapped URL not recorded | Markus Lanz (BGG page credit for photos 41–46) | Current real photo; occupied/completing building, not a visualisation | 2026-11-01 (EXIF) | 2362 × 2953 | Gallery candidate | Not cleared | Blocked |
| `wogenau/wogenau-current-02.jpg` | BGG current-photos page; exact mapped URL not recorded | Markus Lanz (BGG page credit for photos 41–46) | Current real photo; occupied/completing building, not a visualisation | 2026-11-01 (EXIF) | 2953 × 2531 | Gallery candidate | Not cleared | Blocked |
| `wogenau/wogenau-current-03.jpg` | BGG current-photos page; exact mapped URL not recorded | Markus Lanz (BGG page credit for photos 41–46) | Current real photo; occupied/completing building, not a visualisation | 2026-11-01 (EXIF) | 2362 × 2953 | Gallery candidate | Not cleared | Blocked |
| `wogenau/wogenau-current-04.jpg` | BGG current-photos page; exact mapped URL not recorded | Markus Lanz (BGG page credit for photos 41–46) | Current real photo; occupied/completing building, not a visualisation | 2026-11-01 (EXIF) | 2953 × 2742 | Gallery candidate | Not cleared | Blocked |
| `wogenau/wogenau-current-05.jpg` | BGG current-photos page; exact mapped URL not recorded | Markus Lanz (BGG page credit for photos 41–46) | Current real photo; occupied/completing building, not a visualisation | 2026-11-01 (EXIF) | 2835 × 3543 | Gallery candidate | Not cleared | Blocked |
| `wogenau/wogenau-current-06.jpg` | BGG current-photos page; exact mapped URL not recorded | Markus Lanz (BGG page credit for photos 41–46) | Current real photo; occupied/completing building, not a visualisation | 2026-11-01 (EXIF) | 2953 × 2362 | Hero/card candidate | Not cleared | Blocked |

Group notes:

- WOGENAU official material states 55 apartments, more than 300 m² of community
  space, and completion in summer 2026. Re-verify current status before publication.
- Current photos show the building occupied/completing. Do not present them as the
  visualisation, and do not present the visualisation as current state.

## 4. Known WOGENAU BGG source URL set

The exact URL pattern for all current photos was not reconstructed in this package.
The following is the explicitly supplied BGG URL:

```text
https://www.bgg-arch.com/includes/img/uploads_db/Wogenau/WOGENAU_6820-Pano_261101(C)ML%20Kopie.jpg
```

The BGG current-photos page additionally references file identifiers `6901`,
`6886`, `6898`, `6894`, `6897`, `7004`, `7107`, `7123`, and `7194` under the same
`Wogenau` upload directory. Do not invent full URLs for those identifiers; record
them from the page when the per-file mapping is confirmed.

## 5. Required clearance record

Before changing an asset from “Not cleared / Blocked” to publishable, record:

- asset filename and intended route/placement;
- rights holder and exact credit line;
- written permission reference and date;
- permitted media (web, social, print), term, and territory;
- allowed modifications/crops;
- any embargo or takedown condition;
- the approved derivative file and its dimensions;
- who approved it.

Until that record exists, the asset remains local prototype material only.
