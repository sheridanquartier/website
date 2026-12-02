import { isValidElement, type ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import InternDashboardPage from '@/app/intern/dashboard/page'
import KalenderPage from '@/app/intern/kalender/page'
import VerleihpoolPage from '@/app/intern/verleihpool/page'

const internalAuth = vi.hoisted(() => ({
  getInternalSession: vi.fn(),
  getInternalOwner: vi.fn(),
}))

const navigation = vi.hoisted(() => ({
  notFound: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))

const postsRepo = vi.hoisted(() => ({ listActivePosts: vi.fn() }))
const eventsRepo = vi.hoisted(() => ({ listUpcomingEvents: vi.fn() }))
const blogRepo = vi.hoisted(() => ({ listPublishedBlogPosts: vi.fn() }))
const tradesRepo = vi.hoisted(() => ({ listActiveSkills: vi.fn() }))
const lendRepo = vi.hoisted(() => ({ listLendItems: vi.fn() }))

vi.mock('@/lib/auth/internal', () => internalAuth)
vi.mock('next/navigation', () => navigation)
vi.mock('@/lib/db/repositories/posts', () => postsRepo)
vi.mock('@/lib/db/repositories/events', () => eventsRepo)
vi.mock('@/lib/db/repositories/blog', () => blogRepo)
vi.mock('@/lib/db/repositories/trades', () => tradesRepo)
vi.mock('@/lib/db/repositories/lend', () => lendRepo)

function collectText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return ''
  }

  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }

  if (Array.isArray(node)) {
    return node.map(collectText).join(' ')
  }

  if (isValidElement(node)) {
    return collectText((node.props as { children?: ReactNode }).children)
  }

  return ''
}

function signedInSession() {
  internalAuth.getInternalSession.mockResolvedValue({
    authenticated: true,
    sid: 'sid-1',
  } as never)
}

describe('resident pages', () => {
  afterEach(() => {
    internalAuth.getInternalSession.mockReset()
    internalAuth.getInternalOwner.mockReset()
    postsRepo.listActivePosts.mockReset()
    eventsRepo.listUpcomingEvents.mockReset()
    blogRepo.listPublishedBlogPosts.mockReset()
    tradesRepo.listActiveSkills.mockReset()
    lendRepo.listLendItems.mockReset()
  })

  it.each([
    ['dashboard', () => InternDashboardPage()],
    ['calendar', () => KalenderPage()],
    ['lending', () => VerleihpoolPage()],
  ])('redirects the %s page to login without an internal session', async (_label, render) => {
    internalAuth.getInternalSession.mockResolvedValue(null)

    await expect(render()).rejects.toThrow('REDIRECT:/login')
  })

  it('shows the dashboard fallback when repositories fail', async () => {
    signedInSession()
    postsRepo.listActivePosts.mockRejectedValue(new Error('db unavailable'))
    eventsRepo.listUpcomingEvents.mockRejectedValue(new Error('db unavailable'))
    blogRepo.listPublishedBlogPosts.mockRejectedValue(new Error('db unavailable'))
    tradesRepo.listActiveSkills.mockRejectedValue(new Error('db unavailable'))
    lendRepo.listLendItems.mockRejectedValue(new Error('db unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const tree = await InternDashboardPage()

    expect(collectText(tree)).toContain('Einige Bereiche konnten gerade nicht geladen werden.')
    expect(postsRepo.listActivePosts).toHaveBeenCalledWith({ limit: 100, offset: 0, now: expect.any(Date) })
  })

  it('shows the calendar fallback when the events repository fails', async () => {
    signedInSession()
    eventsRepo.listUpcomingEvents.mockRejectedValue(new Error('db unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const tree = await KalenderPage()

    expect(collectText(tree)).toContain(
      'Die Termine konnten gerade nicht vollständig geladen werden.',
    )
    expect(eventsRepo.listUpcomingEvents).toHaveBeenCalledWith({
      limit: 100,
      offset: 0,
      from: expect.any(Date),
    })
  })

  it('shows the lending empty state when the lend repository fails', async () => {
    signedInSession()
    lendRepo.listLendItems.mockRejectedValue(new Error('db unavailable'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const tree = await VerleihpoolPage()

    expect(collectText(tree)).toContain('Noch keine Dinge im Verleihpool')
    expect(lendRepo.listLendItems).toHaveBeenCalledWith({ limit: 100, offset: 0 })
  })
})
