import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/intern/trades/route'
import { PATCH, DELETE } from '@/app/api/intern/trades/[id]/route'
import { getInternalOwner, getInternalSession } from '@/lib/auth/internal'
import {
  createTrade,
  deleteTrade,
  getTradeById,
  listActiveSkills,
  updateTrade,
} from '@/lib/db/repositories/trades'
import type { TradeRow } from '@/lib/db/types'
import { createJsonRequest } from '@/test/support'

vi.mock('@/lib/auth/internal', () => ({
  getInternalSession: vi.fn(),
  getInternalOwner: vi.fn(),
}))

vi.mock('@/lib/db/repositories/trades', () => ({
  listActiveSkills: vi.fn(),
  getTradeById: vi.fn(),
  createTrade: vi.fn(),
  updateTrade: vi.fn(),
  deleteTrade: vi.fn(),
}))

function authenticatedSession() {
  vi.mocked(getInternalSession).mockResolvedValue({ authenticated: true, sid: 'sid-1' } as never)
}

function signedInOwner(ownerId = 'owner-1') {
  authenticatedSession()
  vi.mocked(getInternalOwner).mockResolvedValue(ownerId)
}

function makeTradeRow(overrides: Partial<TradeRow> = {}): TradeRow {
  return {
    id: 'trade-1',
    title: 'Tragehilfe',
    description: 'Kann beim Umzug helfen',
    type: 'skill-angebot',
    offer: 'Zwei kräftige Arme',
    seek: null,
    image_url: null,
    community: 'sheridan-junia',
    contact_name: 'Sam',
    contact_info: 'sam@example.test',
    expires_at: new Date('2030-01-01T10:00:00.000Z'),
    created_by: null,
    creator_session_id: 'owner-1',
    created_at: new Date('2029-12-01T10:00:00.000Z'),
    updated_at: new Date('2029-12-01T10:00:00.000Z'),
    ...overrides,
  }
}

function validTradePayload() {
  return {
    title: 'Tragehilfe',
    description: 'Kann beim Umzug helfen',
    type: 'skill-angebot',
    offer: 'Zwei kräftige Arme',
    seek: null,
    community: 'sheridan-junia',
    contact_name: 'Sam',
    contact_info: 'sam@example.test',
    expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    image_url: null,
  }
}

describe('internal trades api', () => {
  afterEach(() => {
    vi.mocked(getInternalSession).mockReset()
    vi.mocked(getInternalOwner).mockReset()
    vi.mocked(listActiveSkills).mockReset()
    vi.mocked(getTradeById).mockReset()
    vi.mocked(createTrade).mockReset()
    vi.mocked(updateTrade).mockReset()
    vi.mocked(deleteTrade).mockReset()
  })

  it('requires an internal session for GET', async () => {
    vi.mocked(getInternalSession).mockResolvedValue(null)

    const response = await GET(new NextRequest('https://quartier.test/api/intern/trades'))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Nicht autorisiert' })
    expect(listActiveSkills).not.toHaveBeenCalled()
  })

  it('preserves the community filter and returns client-safe rows', async () => {
    const row = makeTradeRow()
    vi.mocked(listActiveSkills).mockResolvedValue([row])
    authenticatedSession()

    const response = await GET(
      new NextRequest('https://quartier.test/api/intern/trades?community=sheridan-junia'),
    )

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toHaveLength(1)
    expect(body[0]).toMatchObject({
      id: 'trade-1',
      type: 'skill-angebot',
      community: 'sheridan-junia',
      expires_at: '2030-01-01T10:00:00.000Z',
      created_at: '2029-12-01T10:00:00.000Z',
    })
    expect(body[0]).not.toHaveProperty('creator_session_id')
    expect(listActiveSkills).toHaveBeenCalledWith(
      expect.objectContaining({
        limit: 100,
        offset: 0,
        community: 'sheridan-junia',
      }),
    )
  })

  it('does not apply the community filter for the alle sentinel', async () => {
    vi.mocked(listActiveSkills).mockResolvedValue([])
    authenticatedSession()

    const response = await GET(
      new NextRequest('https://quartier.test/api/intern/trades?community=alle'),
    )

    expect(response.status).toBe(200)
    expect(listActiveSkills).toHaveBeenCalledWith(
      expect.objectContaining({ community: undefined }),
    )
  })

  it('rejects an invalid community filter', async () => {
    authenticatedSession()

    const response = await GET(
      new NextRequest('https://quartier.test/api/intern/trades?community=evil'),
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({ error: 'Gemeinschaft ist ungültig' })
    expect(listActiveSkills).not.toHaveBeenCalled()
  })

  it('does not leak raw database errors', async () => {
    vi.mocked(listActiveSkills).mockRejectedValue(
      new Error('permission denied for table trades (42501)'),
    )
    authenticatedSession()
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await GET(new NextRequest('https://quartier.test/api/intern/trades'))
    const body = await response.json()

    expect(response.status).toBe(500)
    expect(body).toEqual({ error: 'Einträge konnten nicht geladen werden' })
    expect(JSON.stringify(body)).not.toContain('permission denied')
    expect(JSON.stringify(body)).not.toContain('42501')
  })

  it('rejects unauthenticated writes', async () => {
    vi.mocked(getInternalSession).mockResolvedValue(null)
    vi.mocked(getInternalOwner).mockResolvedValue(null)

    const response = await POST(
      createJsonRequest('https://quartier.test/api/intern/trades', validTradePayload()),
    )

    expect(response.status).toBe(401)
    expect(createTrade).not.toHaveBeenCalled()
  })

  it('binds created trades to the current owner id', async () => {
    vi.mocked(createTrade).mockResolvedValue(makeTradeRow())
    signedInOwner('owner-1')

    const response = await POST(
      createJsonRequest('https://quartier.test/api/intern/trades', validTradePayload()),
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ id: 'trade-1' })
    expect(createTrade).toHaveBeenCalledWith(
      expect.objectContaining({
        creator_session_id: 'owner-1',
        title: 'Tragehilfe',
        community: 'sheridan-junia',
      }),
    )
  })

  it('returns a generic error when creating a trade fails', async () => {
    vi.mocked(createTrade).mockRejectedValue(new Error('insert failed'))
    signedInOwner('owner-1')
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await POST(
      createJsonRequest('https://quartier.test/api/intern/trades', validTradePayload()),
    )

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Eintrag konnte nicht gespeichert werden',
    })
  })

  it('blocks updates from a different owner', async () => {
    vi.mocked(getTradeById).mockResolvedValue(
      makeTradeRow({ creator_session_id: 'owner-1' }),
    )
    signedInOwner('owner-2')

    const response = await PATCH(
      createJsonRequest(
        'https://quartier.test/api/intern/trades/trade-1',
        validTradePayload(),
        { method: 'PATCH' },
      ),
      { params: Promise.resolve({ id: 'trade-1' }) },
    )

    expect(response.status).toBe(403)
    expect(updateTrade).not.toHaveBeenCalled()
  })

  it('returns 404 for a missing trade update', async () => {
    vi.mocked(getTradeById).mockResolvedValue(null)
    signedInOwner('owner-1')

    const response = await PATCH(
      createJsonRequest(
        'https://quartier.test/api/intern/trades/trade-1',
        validTradePayload(),
        { method: 'PATCH' },
      ),
      { params: Promise.resolve({ id: 'trade-1' }) },
    )

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ error: 'Eintrag nicht gefunden' })
    expect(updateTrade).not.toHaveBeenCalled()
  })

  it('updates owned trades', async () => {
    vi.mocked(getTradeById).mockResolvedValue(
      makeTradeRow({ creator_session_id: 'owner-1' }),
    )
    vi.mocked(updateTrade).mockResolvedValue(makeTradeRow())
    signedInOwner('owner-1')

    const response = await PATCH(
      createJsonRequest(
        'https://quartier.test/api/intern/trades/trade-1',
        validTradePayload(),
        { method: 'PATCH' },
      ),
      { params: Promise.resolve({ id: 'trade-1' }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
    expect(updateTrade).toHaveBeenCalledWith(
      'trade-1',
      'owner-1',
      expect.objectContaining({ title: 'Tragehilfe' }),
    )
  })

  it('deletes owned trades', async () => {
    vi.mocked(getTradeById).mockResolvedValue(
      makeTradeRow({ creator_session_id: 'owner-1' }),
    )
    vi.mocked(deleteTrade).mockResolvedValue(true)
    signedInOwner('owner-1')

    const response = await DELETE(
      new NextRequest('https://quartier.test/api/intern/trades/trade-1'),
      { params: Promise.resolve({ id: 'trade-1' }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ success: true })
    expect(deleteTrade).toHaveBeenCalledWith('trade-1', 'owner-1')
  })

  it('returns 404 when deleting a missing trade', async () => {
    vi.mocked(getTradeById).mockResolvedValue(null)
    signedInOwner('owner-1')

    const response = await DELETE(
      new NextRequest('https://quartier.test/api/intern/trades/trade-1'),
      { params: Promise.resolve({ id: 'trade-1' }) },
    )

    expect(response.status).toBe(404)
    expect(deleteTrade).not.toHaveBeenCalled()
  })
})
