import { test } from '@playwright/test'
import {
  assertLocalImagesLoaded,
  assertNoHorizontalOverflow,
  open,
  screenshotPath,
} from './helpers/common'
import {
  homepageWidths,
  publicScreenshotRoutes,
  type PublicRoute,
} from './helpers/routes'

const viewportHeight = 900

for (const width of homepageWidths) {
  test(`screenshot: homepage @ ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: viewportHeight })
    await open(page, '/')
    await assertLocalImagesLoaded(page, 1, `homepage @ ${width}px`)
    await assertNoHorizontalOverflow(page, `homepage @ ${width}px`)

    await page.screenshot({
      path: screenshotPath(`home-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    })
  })
}

async function captureRoute(page: Parameters<typeof open>[0], route: PublicRoute, width: number) {
  await page.setViewportSize({ width, height: viewportHeight })
  await open(page, route.path)
  await assertLocalImagesLoaded(page, route.minimumLocalImages, `${route.path} @ ${width}px`)
  await assertNoHorizontalOverflow(page, `${route.path} @ ${width}px`)

  await page.screenshot({
    path: screenshotPath(`${route.name}-${width}.png`),
    fullPage: true,
    animations: 'disabled',
  })
}

for (const route of publicScreenshotRoutes) {
  for (const width of [390, 1440] as const) {
    test(`screenshot: ${route.path} @ ${width}px`, async ({ page }) => {
      await captureRoute(page, route, width)
    })
  }
}
