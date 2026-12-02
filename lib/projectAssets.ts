/**
 * Zentrale Bildquellen der drei öffentlichen Wohnprojekte.
 *
 * Standardmäßig werden ausschließlich bereits eingecheckte Dateien aus
 * `public/images` verwendet. Die lokal vorliegenden, noch nicht
 * rechtsgeklärten Prototyp-Bilder werden nur aktiviert, wenn beim Build
 * ausdrücklich `NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS=true` gesetzt ist.
 *
 * Wichtig: Es wird nie direkt aus dem Ordner `Bilder/` importiert.
 */

export type ProjectKey = 'sheridan-junia' | 'wagnisshare' | 'wogenau'

export interface ProjectImage {
  src: string
  alt: string
}

export interface ProjectAssetSet {
  hero: ProjectImage
  card: ProjectImage
  gallery: ProjectImage[]
}

const prototypeEnabled = process.env.NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS === 'true'

const trackedAssets: Record<ProjectKey, ProjectAssetSet> = {
  'sheridan-junia': {
    hero: {
      src: '/images/SheridanParkUndJunia/Parkansicht.jpg',
      alt: 'Sheridan Park & Junia vom Sheridanpark aus gesehen',
    },
    card: {
      src: '/images/SheridanParkUndJunia/Parkansicht.jpg',
      alt: 'Sheridan Park & Junia im Sheridanpark',
    },
    gallery: [
      { src: '/images/SheridanParkUndJunia/Parkansicht.jpg', alt: 'Parkansicht von Sheridan Park & Junia' },
      { src: '/images/SheridanParkUndJunia/IMG_8493_gallery.jpg', alt: 'Häuser und Hof von Sheridan Park & Junia' },
      { src: '/images/SheridanParkUndJunia/IMG_8670_gallery.jpg', alt: 'Gemeinschaftsbereich im Kulturschuppen' },
      { src: '/images/SheridanParkUndJunia/IMG_9669_gallery.jpg', alt: 'Garten des Gästeappartements' },
      { src: '/images/SheridanParkUndJunia/IMG_8505_gallery.jpg', alt: 'Innenhof und Fahrradschuppen' },
      { src: '/images/SheridanParkUndJunia/Innenhof.jpg', alt: 'Innenhof von Sheridan Park & Junia' },
    ],
  },
  wagnisshare: {
    hero: {
      src: '/images/Wagnis/250516_wagnisSHARE_Richtfest von oben_Foto Holger Gollan-Brink (5).png',
      alt: 'wagnisSHARE beim Richtfest aus der Vogelperspektive',
    },
    card: {
      src: '/images/Wagnis/csm_Wagnisshare_Rendering_c_binderholz_cc05340f5b.jpg',
      alt: 'Visualisierung des wagnisSHARE-Ensembles',
    },
    gallery: [
      {
        src: '/images/Wagnis/250516_wagnisSHARE_Richtfest von oben_Foto Holger Gollan-Brink (5).png',
        alt: 'wagnisSHARE beim Richtfest',
      },
      {
        src: '/images/Wagnis/csm_Wagnisshare_Rendering_c_binderholz_cc05340f5b.jpg',
        alt: 'Visualisierung von wagnisSHARE',
      },
      {
        src: '/images/Wagnis/240705_wSHARE_Grundsteinlegung_Baugruppe_Architekten2.jpeg',
        alt: 'Grundsteinlegung von wagnisSHARE',
      },
      { src: '/images/Wagnis/250516_Richtfest_Gäste_a.jpeg', alt: 'Richtfest mit Gästen bei wagnisSHARE' },
      { src: '/images/Wagnis/wagnis_share_fsf0301_Ausschnitt.jpeg', alt: 'Architekturansicht von wagnisSHARE' },
    ],
  },
  wogenau: {
    hero: {
      src: '/images/Wogenau/modell_wogenau_2024_foto_c_.jpg.webp',
      alt: 'Architekturmodell von WOGENAU',
    },
    card: {
      src: '/images/Wogenau/modell_wogenau_2024_foto_c_.jpg.webp',
      alt: 'Modell des WOGENAU-Holzbaus',
    },
    gallery: [
      { src: '/images/Wogenau/modell_wogenau_2024_foto_c_.jpg.webp', alt: 'Architekturmodell von WOGENAU' },
      { src: '/images/Wogenau/spatenstich_wogenau.jpeg', alt: 'Spatenstich des Projekts WOGENAU' },
    ],
  },
}

/**
 * Lokale Prototyp-Dateien. Sie sind bewusst nur über den Opt-in-Flag
 * erreichbar und werden im Standard-Deployment nicht ausgeliefert.
 */
const prototypeAssets: Record<ProjectKey, ProjectAssetSet> = {
  'sheridan-junia': {
    hero: {
      src: '/prototype-assets/sheridan-junia/lattke-bild-1.jpg',
      alt: 'Sheridan Park & Junia, Architekturaufnahme (Prototyp)',
    },
    card: {
      src: '/prototype-assets/sheridan-junia/lattke-bild-1.jpg',
      alt: 'Sheridan Park & Junia, Architekturaufnahme (Prototyp)',
    },
    gallery: [
      { src: '/prototype-assets/sheridan-junia/lattke-bild-1.jpg', alt: 'Sheridan Park & Junia, Architekturaufnahme (Prototyp)' },
      ...trackedAssets['sheridan-junia'].gallery.slice(0, 4),
    ],
  },
  wagnisshare: {
    hero: {
      src: '/prototype-assets/wagnisshare/dsc6014-a.jpg',
      alt: 'wagnisSHARE, Architekturaufnahme (Prototyp)',
    },
    card: {
      src: '/prototype-assets/wagnisshare/dsc6014-a.jpg',
      alt: 'wagnisSHARE, Architekturaufnahme (Prototyp)',
    },
    gallery: [
      { src: '/prototype-assets/wagnisshare/dsc6014-a.jpg', alt: 'wagnisSHARE, Architekturaufnahme (Prototyp)' },
      ...trackedAssets.wagnisshare.gallery.slice(0, 3),
    ],
  },
  wogenau: {
    hero: {
      src: '/prototype-assets/wogenau/wogenau-current-06.jpg',
      alt: 'WOGENAU, aktuelle Architekturaufnahme (Prototyp)',
    },
    card: {
      src: '/prototype-assets/wogenau/wogenau-current-06.jpg',
      alt: 'WOGENAU, aktuelle Architekturaufnahme (Prototyp)',
    },
    gallery: [
      { src: '/prototype-assets/wogenau/wogenau-current-06.jpg', alt: 'WOGENAU, aktuelle Architekturaufnahme (Prototyp)' },
      ...trackedAssets.wogenau.gallery,
    ],
  },
}

export const projectAssets: Record<ProjectKey, ProjectAssetSet> = prototypeEnabled
  ? prototypeAssets
  : trackedAssets

export const isPrototypeAssetsEnabled = prototypeEnabled
