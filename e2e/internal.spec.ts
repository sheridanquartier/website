import { expect, test } from '@playwright/test'
import { expectInternalSessionCookie, loginInternal } from './helpers/auth'
import {
  assertNoHorizontalOverflow,
  collectPageErrors,
  expectNoPageErrors,
  open,
  screenshotPath,
} from './helpers/common'
import { hasInternalPassword } from './helpers/env'
import { internalRoutes, internalScreenshotWidths } from './helpers/routes'

for (const route of internalRoutes) {
  for (const width of internalScreenshotWidths) {
    test(`internal: ${route.path} @ ${width}px`, async ({ page }) => {
      test.skip(
        !hasInternalPassword,
        'INTERNAL_PASSWORD is not configured; authenticated journeys are unavailable'
      )

      const pageErrors = collectPageErrors(page)
      await page.setViewportSize({ width, height: 900 })

      const loginResponse = await loginInternal(page)
      expect(
        loginResponse.status(),
        'internal login must succeed; the local server uses the Playwright-only cookie secret'
      ).toBe(200)
      await expectInternalSessionCookie(page)

      await open(page, route.path)

      const pathname = new URL(page.url()).pathname
      expect(
        pathname.startsWith('/intern'),
        `${route.path}: expected to stay inside /intern, reached ${pathname}`
      ).toBe(true)
      await expect(page.locator('[data-intern-shell]')).toBeVisible()

      // Client-rendered collections normally leave their loading copy once the
      // local API replies. Offline backend failures are allowed to settle into
      // the page's own error/empty state rather than being faked.
      await page
        .waitForFunction(
          () => !document.body.innerText.includes('werden geladen'),
          undefined,
          { timeout: 5_000 }
        )
        .catch(() => undefined)

      await assertNoHorizontalOverflow(page, `${route.path} @ ${width}px`)
      await page.screenshot({
        path: screenshotPath(`intern-${route.name}-${width}.png`),
        fullPage: true,
        animations: 'disabled',
      })
      await expectNoPageErrors(pageErrors, `${route.path} @ ${width}px`)
    })
  }
}
