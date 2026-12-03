import { expect, test } from '@playwright/test'
import {
  assertLocalImagesLoaded,
  assertNoHorizontalOverflow,
  assertApprovedRedesignAssetsUsed,
  collectPageErrors,
  expectNoPageErrors,
  expectVisibleHeading,
  expectVisibleSiteNavigation,
  open,
} from './helpers/common'
import { publicRoutes } from './helpers/routes'

for (const route of publicRoutes) {
  test(`public smoke: ${route.path}`, async ({ page }) => {
    const pageErrors = collectPageErrors(page)
    const response = await open(page, route.path)

    expect(response?.status(), `${route.path}: document response status`).toBe(200)

    await expectVisibleHeading(page)
    await expectVisibleSiteNavigation(page)

    if (route.expectMapFrame) {
      await expect(
        page.locator('iframe[title*="Quartierskarte"]'),
        `${route.path}: expected the documented Google map iframe`
      ).toBeVisible()
    }

    await assertLocalImagesLoaded(page, route.minimumLocalImages, route.path)
    if (route.expectRedesignAssets) {
      await assertApprovedRedesignAssetsUsed(page, route.path)
    }
    await assertNoHorizontalOverflow(page, route.path)
    await expectNoPageErrors(pageErrors, route.path)
  })
}
