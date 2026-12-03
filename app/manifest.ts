import type { MetadataRoute } from 'next'

const SHORTCUT_ICON = {
  src: '/icon/192',
  sizes: '192x192',
  type: 'image/png',
}

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sheridan Quartier',
    short_name: 'Quartier',
    description:
      'Bewohnerportal für Neuigkeiten, Schwarzes Brett, Kalender, Raumbuchungen, Verleihpool und Nachbarschaftshilfe im Sheridan Quartier.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F5F2EB',
    theme_color: '#344D41',
    categories: ['community', 'lifestyle', 'productivity'],
    lang: 'de',
    shortcuts: [
      {
        name: 'Mein Quartier',
        short_name: 'Quartier',
        url: '/intern/dashboard',
        icons: [SHORTCUT_ICON],
      },
      {
        name: 'Schwarzes Brett',
        short_name: 'Brett',
        url: '/intern/schwarzes-brett',
        icons: [SHORTCUT_ICON],
      },
      {
        name: 'Kalender',
        short_name: 'Kalender',
        url: '/intern/kalender',
        icons: [SHORTCUT_ICON],
      },
    ],
    icons: [
      {
        src: '/icon/192',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon/512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}
