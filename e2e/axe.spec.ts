import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { expectInternalSessionCookie, loginInternal } from './helpers/auth'
import { open, screenshotPath } from './helpers/common'
import { hasInternalPassword } from './helpers/env'

const WCAG_22_AA_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
]

const SERIOUS_IMPACTS = new Set(['serious', 'critical'])

async function runAxe(page: Page, label: string, testInfo: TestInfo) {
  const builder = new AxeBuilder({ page }).withTags(WCAG_22_AA_TAGS)

  // The embedded Google map is third-party content. Only that iframe is
  // excluded; no rule or application content is disabled.
  if (await page.locator('iframe[src*="google.com/maps"]').count()) {
    builder.exclude('iframe[src*="google.com/maps"]')
  }

  const results = await builder.analyze()
  const seriousCritical = results.violations.filter((violation) =>
    SERIOUS_IMPACTS.has(violation.impact ?? '')
  )
  const otherViolations = results.violations.filter(
    (violation) => !SERIOUS_IMPACTS.has(violation.impact ?? '')
  )

  const report = {
    label,
    url: page.url(),
    tags: WCAG_22_AA_TAGS,
    excludedSelectors: ['iframe[src*="google.com/maps"] (third-party Google map only)'],
    summary: {
      violations: results.violations.length,
      seriousCritical: seriousCritical.length,
      other: otherViolations.length,
      passes: results.passes.length,
      incomplete: results.incomplete.length,
    },
    violations: results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      helpUrl: violation.helpUrl,
      tags: violation.tags,
      nodes: violation.nodes.map((node) => ({
        target: node.target,
        html: node.html,
        failureSummary: node.failureSummary,
      })),
    })),
  }

  const reportPath = screenshotPath(`axe-${label}.json`)
  writeFileSync(reportPath, JSON.stringify(report, null, 2))
  await testInfo.attach(`axe-${label}`, {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  })

  console.log(
    `[axe:${label}] violations=${report.summary.violations} serious/critical=${report.summary.seriousCritical} other=${report.summary.other} incomplete=${report.summary.incomplete}`
  )
  for (const violation of results.violations) {
    console.log(
      `[axe:${label}] ${violation.impact ?? 'unknown'}: ${violation.id} (${violation.nodes.length} node${violation.nodes.length === 1 ? '' : 's'})`
    )
  }

  expect(
    seriousCritical.map((violation) => `${violation.impact}:${violation.id}`),
    `${label}: serious/critical WCAG 2.2 AA violations must be fixed`
  ).toEqual([])
}

test('axe: homepage (WCAG 2.2 AA)', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/')
  await runAxe(page, 'homepage', testInfo)
})

test('axe: login (WCAG 2.2 AA)', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/login')
  await runAxe(page, 'login', testInfo)
})

test('axe: authenticated dashboard (WCAG 2.2 AA)', async ({ page }, testInfo) => {
  test.skip(
    !hasInternalPassword,
    'INTERNAL_PASSWORD is not configured; authenticated dashboard is unavailable'
  )

  await page.setViewportSize({ width: 1440, height: 900 })

  const loginResponse = await loginInternal(page)
  expect(loginResponse.status(), 'internal login must succeed for dashboard axe scan').toBe(200)
  await expectInternalSessionCookie(page)

  await open(page, '/intern/dashboard')
  expect(new URL(page.url()).pathname.startsWith('/intern')).toBe(true)
  await expect(page.locator('[data-intern-shell]')).toBeVisible()

  await runAxe(page, 'dashboard', testInfo)
})
