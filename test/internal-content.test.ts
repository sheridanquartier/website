import { describe, expect, it } from 'vitest'
import { validatePostPayload, validateTradePayload } from '@/lib/security/internalContent'

const DAY_MS = 24 * 60 * 60 * 1000

function postPayload(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Test',
    description: 'Beschreibung',
    type: 'angebot',
    category: 'Gegenstände',
    community: 'wogenau',
    contact_name: 'Max',
    contact_info: 'max@example.com',
    expires_at: new Date(Date.now() + DAY_MS).toISOString(),
    offer: null,
    seek: null,
    image_url: null,
    ...overrides,
  }
}

function tradePayload(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Biete Hilfe',
    description: 'Kann beim Tragen helfen',
    type: 'skill-angebot',
    community: 'wogenau',
    contact_name: 'Mia',
    contact_info: 'mia@example.com',
    expires_at: new Date(Date.now() + DAY_MS).toISOString(),
    offer: 'Tragehilfe',
    seek: null,
    image_url: null,
    ...overrides,
  }
}

describe('validatePostPayload', () => {
  it('rejects invalid communities', () => {
    const result = validatePostPayload({
      title: 'Test',
      description: 'Beschreibung',
      type: 'angebot',
      category: 'Gegenstände',
      community: 'evil',
      contact_name: 'Max',
      contact_info: 'max@example.com',
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      image_url: null,
    })

    expect(result.success).toBe(false)
  })

  it('rejects image URLs outside protected storage', () => {
    const result = validatePostPayload({
      title: 'Test',
      description: 'Beschreibung',
      type: 'angebot',
      category: 'Gegenstände',
      community: 'wogenau',
      contact_name: 'Max',
      contact_info: 'max@example.com',
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      image_url: 'https://evil.example.com/test.png',
    })

    expect(result.success).toBe(false)
  })
})

describe('validateTradePayload', () => {
  it('accepts valid trade payloads', () => {
    const result = validateTradePayload({
      title: 'Biete Hilfe',
      description: 'Kann beim Tragen helfen',
      type: 'skill-angebot',
      offer: 'Tragehilfe',
      seek: null,
      community: 'sheridan-junia',
      contact_name: 'Mia',
      contact_info: 'mia@example.com',
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      image_url: null,
    })

    expect(result.success).toBe(true)
  })
})

describe('content validation boundaries', () => {
  it('accepts titles at the length limit and rejects longer ones', () => {
    expect(validatePostPayload(postPayload({ title: 'a'.repeat(120) })).success).toBe(true)
    expect(validatePostPayload(postPayload({ title: 'a'.repeat(121) })).success).toBe(false)
  })

  it('accepts descriptions at the length limit and rejects longer ones', () => {
    expect(validatePostPayload(postPayload({ description: 'a'.repeat(3000) })).success).toBe(true)
    expect(validatePostPayload(postPayload({ description: 'a'.repeat(3001) })).success).toBe(false)
  })

  it('normalizes repeated whitespace', () => {
    const result = validatePostPayload(
      postPayload({ title: '  Werkzeug   verleihen  ', contact_name: '  Max   Mustermann ' })
    )

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.title).toBe('Werkzeug verleihen')
      expect(result.data.contact_name).toBe('Max Mustermann')
    }
  })

  it('rejects expired and excessively distant expiry dates', () => {
    expect(
      validatePostPayload(postPayload({ expires_at: new Date(Date.now() - DAY_MS).toISOString() })).success
    ).toBe(false)
    expect(
      validatePostPayload(postPayload({ expires_at: new Date(Date.now() + 181 * DAY_MS).toISOString() })).success
    ).toBe(false)
    expect(validatePostPayload(postPayload({ expires_at: 'not-a-date' })).success).toBe(false)
  })

  it('accepts an expiry date at the maximum allowed horizon', () => {
    const result = validatePostPayload(
      postPayload({ expires_at: new Date(Date.now() + 180 * DAY_MS).toISOString() })
    )

    expect(result.success).toBe(true)
  })

  it('rejects unknown post types and categories', () => {
    expect(validatePostPayload(postPayload({ type: 'unknown' })).success).toBe(false)
    expect(validatePostPayload(postPayload({ category: 'Unbekannt' })).success).toBe(false)
  })

  it('rejects optional detail fields over the length limit', () => {
    expect(validatePostPayload(postPayload({ offer: 'a'.repeat(121) })).success).toBe(false)
    expect(validateTradePayload(tradePayload({ seek: 'a'.repeat(121) })).success).toBe(false)
  })

  it('accepts the canonical relative protected image URL and preserves it', () => {
    const relative = '/api/files/internal/owner-1/1700000000000-bild.png'

    const post = validatePostPayload(postPayload({ image_url: relative }))
    expect(post.success).toBe(true)
    if (post.success) {
      expect(post.data.image_url).toBe(relative)
    }

    const trade = validateTradePayload(tradePayload({ image_url: relative }))
    expect(trade.success).toBe(true)
    if (trade.success) {
      expect(trade.data.image_url).toBe(relative)
    }
  })

  it('rejects absolute, protocol-relative, backslash and traversal image URLs', () => {
    const path = '/api/files/internal/owner-1/1700000000000-bild.png'
    const rejected = [
      `https://quartier.test${path}`,
      `http://quartier.test${path}`,
      `https://foreign.example${path}`,
      `//foreign.example${path}`,
      '/api\\files\\internal\\owner-1\\1700000000000-bild.png',
      '/api/files/internal/../1700000000000-bild.png',
      '/api/files/internal/%2e%2e/1700000000000-bild.png',
      '/api/files/internal/owner-1/bild.gif',
    ]

    for (const imageUrl of rejected) {
      expect(validatePostPayload(postPayload({ image_url: imageUrl })).success).toBe(false)
      expect(validateTradePayload(tradePayload({ image_url: imageUrl })).success).toBe(false)
    }
  })

  it('rejects image URLs over the length limit', () => {
    const longUrl = `/api/files/internal/owner-1/${'a'.repeat(500)}.png`

    expect(validatePostPayload(postPayload({ image_url: longUrl })).success).toBe(false)
  })

  it('rejects unknown trade types', () => {
    expect(validateTradePayload(tradePayload({ type: 'angebot' })).success).toBe(false)
  })
})
