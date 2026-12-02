import { expect, test } from '@playwright/test'
import { loginAdmin } from './helpers/auth'
import {
  assertNoHorizontalOverflow,
  open,
  screenshotPath,
} from './helpers/common'
import { hasAdminCredentials } from './helpers/env'

for (const width of [390, 1440] as const) {
  test(`admin login screenshot @ ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const response = await open(page, '/admin/login')

    expect(response?.status(), '/admin/login response status').toBe(200)
    await expect(page.getByRole('heading', { name: 'Admin-Anmeldung' })).toBeVisible()
    await expect(page.locator('#username')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await assertNoHorizontalOverflow(page, `/admin/login @ ${width}px`)

    await page.screenshot({
      path: screenshotPath(`admin-login-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    })
  })
}

test.describe('protected admin pages', () => {
  test.skip(
    !hasAdminCredentials,
    'No authorized admin credentials are present in the environment; protected admin pages were not tested'
  )

  test('admin dashboard screenshot @ 1440px', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })

    const loginResponse = await loginAdmin(page)
    expect(loginResponse.status(), 'admin login must succeed').toBe(200)

    await open(page, '/admin/dashboard')
    expect(new URL(page.url()).pathname.startsWith('/admin')).toBe(true)
    await assertNoHorizontalOverflow(page, '/admin/dashboard @ 1440px')

    await page.screenshot({
      path: screenshotPath('admin-dashboard-1440.png'),
      fullPage: true,
      animations: 'disabled',
    })
  })
})
