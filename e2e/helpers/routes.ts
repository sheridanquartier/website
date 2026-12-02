export interface PublicRoute {
  path: string
  name: string
  minimumLocalImages: number
  expectMapFrame?: boolean
  expectPrototypeAssets?: boolean
}

export const publicRoutes: PublicRoute[] = [
  { path: '/', name: 'home', minimumLocalImages: 1, expectPrototypeAssets: true },
  { path: '/quartier', name: 'quartier', minimumLocalImages: 0, expectMapFrame: true },
  {
    path: '/projekte',
    name: 'projekte',
    minimumLocalImages: 3,
    expectPrototypeAssets: true,
  },
  {
    path: '/projekte/sheridan-junia',
    name: 'projekt-sheridan-junia',
    minimumLocalImages: 1,
    expectPrototypeAssets: true,
  },
  {
    path: '/projekte/wagnisshare',
    name: 'projekt-wagnisshare',
    minimumLocalImages: 1,
    expectPrototypeAssets: true,
  },
  {
    path: '/projekte/wogenau',
    name: 'projekt-wogenau',
    minimumLocalImages: 1,
    expectPrototypeAssets: true,
  },
  { path: '/neuigkeiten', name: 'neuigkeiten', minimumLocalImages: 0 },
  { path: '/login', name: 'login', minimumLocalImages: 0 },
  { path: '/impressum', name: 'impressum', minimumLocalImages: 0 },
  { path: '/datenschutz', name: 'datenschutz', minimumLocalImages: 0 },
]

export const publicScreenshotRoutes: PublicRoute[] = [
  {
    path: '/projekte/sheridan-junia',
    name: 'projekt-sheridan-junia',
    minimumLocalImages: 1,
  },
  {
    path: '/projekte/wagnisshare',
    name: 'projekt-wagnisshare',
    minimumLocalImages: 1,
  },
  {
    path: '/projekte/wogenau',
    name: 'projekt-wogenau',
    minimumLocalImages: 1,
  },
  { path: '/quartier', name: 'quartier', minimumLocalImages: 0, expectMapFrame: true },
  { path: '/neuigkeiten', name: 'neuigkeiten', minimumLocalImages: 0 },
  { path: '/login', name: 'login', minimumLocalImages: 0 },
]

export const homepageWidths = [375, 390, 430, 768, 1024, 1440, 1920] as const

export const internalRoutes = [
  { path: '/intern/dashboard', name: 'dashboard' },
  { path: '/intern/schwarzes-brett', name: 'schwarzes-brett' },
  { path: '/intern/kalender', name: 'kalender' },
  { path: '/intern/verleihpool', name: 'verleihpool' },
  { path: '/intern/skills', name: 'skills' },
  { path: '/intern/raumbuchungen', name: 'raumbuchungen' },
] as const

export const internalScreenshotWidths = [390, 1440] as const
