import { expect, type APIResponse, type Page } from '@playwright/test'
import { getAdminCredentials, getInternalPassword } from './env'

export async function loginInternal(page: Page): Promise<APIResponse> {
  return page.request.post('/api/auth/login', {
    data: { password: getInternalPassword() },
  })
}

export async function expectInternalSessionCookie(page: Page) {
  const cookies = await page.context().cookies()
  const session = cookies.find((cookie) => cookie.name === 'quartier_session')
  expect(session?.value, 'internal login did not set quartier_session').toBeTruthy()
}

export async function loginAdmin(page: Page): Promise<APIResponse> {
  const { username, password } = getAdminCredentials()

  return page.request.post('/api/admin/login', {
    data: { username, password },
  })
}
