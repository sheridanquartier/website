import { expect, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

export const screenshotDir = path.join(process.cwd(), 'Bilder', 'qa-screenshots')

export function ensureScreenshotDir() {
  mkdirSync(screenshotDir, { recursive: true })
}

export function screenshotPath(fileName: string) {
  ensureScreenshotDir()
  return path.join(screenshotDir, fileName)
}

/**
 * The connected Google map iframe is third-party content. Offline it may never
 * finish its own network lifecycle, so wait for the document rather than the
 * whole frame tree.
 */
export async function open(page: Page, pathname: string) {
  const response = await page.goto(pathname, { waitUntil: 'domcontentloaded' })
  await page.evaluate(async () => {
    if (document.fonts) {
      await document.fonts.ready
    }
  })
  // Allow hydrated client components to settle before measuring or capturing.
  await page.waitForTimeout(150)
  return response
}

export function collectPageErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

export async function expectVisibleHeading(page: Page) {
  await expect(page.locator('h1').first()).toBeVisible()
}

export async function expectVisibleSiteNavigation(page: Page) {
  await expect(page.locator('header').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /Sheridan Quartier/i }).first()).toBeVisible()
}

export async function assertNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    documentScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }))

  const widest = Math.max(metrics.documentScrollWidth, metrics.bodyScrollWidth)
  expect(
    widest,
    `${label}: horizontal overflow (${widest}px content in ${metrics.clientWidth}px viewport)`
  ).toBeLessThanOrEqual(metrics.clientWidth + 1)
}

async function scrollThroughPage(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(320, Math.floor(window.innerHeight * 0.8))
    let previousHeight = 0

    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolve) => window.setTimeout(resolve, 40))

      // Lazy media can increase the document height while loading.
      if (document.documentElement.scrollHeight > previousHeight) {
        previousHeight = document.documentElement.scrollHeight
      }
    }

    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(100)
}

function isLocalImage(src: string) {
  const decoded = decodeURIComponent(src)
  return decoded.includes('/images/') || decoded.includes('/prototype-assets/')
}

/**
 * Scrolls lazy images into view, then verifies every locally served image has
 * actually decoded. Remote Supabase images are intentionally excluded because
 * this suite runs without internet access.
 */
export async function assertLocalImagesLoaded(
  page: Page,
  minimum: number,
  label: string
) {
  await scrollThroughPage(page)

  const localImageCount = await page.evaluate(() => {
    return Array.from(document.images).filter((image) => {
      const src = image.currentSrc || image.src || ''
      const decoded = decodeURIComponent(src)
      return decoded.includes('/images/') || decoded.includes('/prototype-assets/')
    }).length
  })

  expect(
    localImageCount,
    `${label}: expected at least ${minimum} local image(s)`
  ).toBeGreaterThanOrEqual(minimum)

  await expect
    .poll(
      async () =>
        page.evaluate(() =>
          Array.from(document.images).filter((image) => {
            const src = image.currentSrc || image.src || ''
            const decoded = decodeURIComponent(src)
            const local =
              decoded.includes('/images/') || decoded.includes('/prototype-assets/')
            return local && (!image.complete || image.naturalWidth === 0)
          }).length
        ),
      {
        message: `${label}: local images did not finish loading`,
        timeout: 10_000,
      }
    )
    .toBe(0)
}

export async function expectNoPageErrors(errors: string[], label: string) {
  expect(errors, `${label}: uncaught page errors`).toEqual([])
}

/**
 * The suite starts Next with NEXT_PUBLIC_REDESIGN_PROTOTYPE_ASSETS=true. Project
 * artwork sourced from the ignored local prototype folder must therefore be the
 * images under test, not only the tracked fallback images.
 */
export async function assertPrototypeAssetsUsed(page: Page, label: string) {
  const count = await page.evaluate(() =>
    Array.from(document.images).filter((image) => {
      const src = image.currentSrc || image.src || ''
      return decodeURIComponent(src).includes('/prototype-assets/')
    }).length
  )

  expect(
    count,
    `${label}: expected at least one local prototype image to be exercised`
  ).toBeGreaterThan(0)
}

export { isLocalImage }
