import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getStorageConfig, UPLOADS_BUCKET } from '@/lib/storage/config'

const REQUIRED_KEYS = [
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'AWS_ENDPOINT_URL_S3',
  'AWS_REGION',
] as const

const VALID_CONFIG = {
  AWS_ACCESS_KEY_ID: 'test-access-key',
  AWS_SECRET_ACCESS_KEY: 'test-secret-key',
  AWS_ENDPOINT_URL_S3: 'https://storage.example.test',
  AWS_REGION: 'eu-central-1',
}

const originalEnv = Object.fromEntries(
  REQUIRED_KEYS.map((key) => [key, process.env[key]])
) as Record<(typeof REQUIRED_KEYS)[number], string | undefined>
const originalNodeEnv = process.env.NODE_ENV

function setNodeEnv(value: string | undefined) {
  const env = process.env as Record<string, string | undefined>

  if (value === undefined) {
    delete env.NODE_ENV
  } else {
    env.NODE_ENV = value
  }
}

function restoreNodeEnv() {
  setNodeEnv(originalNodeEnv)
}

function restoreEnv() {
  for (const key of REQUIRED_KEYS) {
    const value = originalEnv[key]

    if (value === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = value
    }
  }

  restoreNodeEnv()
}

describe('Neon storage configuration', () => {
  beforeEach(() => {
    Object.assign(process.env, VALID_CONFIG)
  })

  afterEach(() => {
    restoreEnv()
  })

  it('uses the private uploads bucket and path-style S3 endpoint', () => {
    const config = getStorageConfig()

    expect(config).toEqual({
      bucket: UPLOADS_BUCKET,
      region: 'eu-central-1',
      endpoint: 'https://storage.example.test',
      credentials: {
        accessKeyId: 'test-access-key',
        secretAccessKey: 'test-secret-key',
      },
      forcePathStyle: true,
    })
    expect(config.bucket).toBe('uploads')
  })

  it.each(REQUIRED_KEYS)('fails closed when %s is missing', (key) => {
    delete process.env[key]

    expect(() => getStorageConfig()).toThrow(key)
  })

  it('rejects an invalid endpoint URL', () => {
    process.env.AWS_ENDPOINT_URL_S3 = 'not a url'

    expect(() => getStorageConfig()).toThrow('AWS_ENDPOINT_URL_S3')
  })

  it('rejects a non-HTTP endpoint', () => {
    process.env.AWS_ENDPOINT_URL_S3 = 'ftp://storage.example.test'

    expect(() => getStorageConfig()).toThrow('AWS_ENDPOINT_URL_S3')
  })

  it('rejects plain HTTP in production even for localhost', () => {
    setNodeEnv('production')
    process.env.AWS_ENDPOINT_URL_S3 = 'http://storage.example.test'

    expect(() => getStorageConfig()).toThrow('AWS_ENDPOINT_URL_S3 muss HTTPS verwenden.')

    process.env.AWS_ENDPOINT_URL_S3 = 'http://localhost:9000'

    expect(() => getStorageConfig()).toThrow('AWS_ENDPOINT_URL_S3 muss HTTPS verwenden.')
  })

  it('allows plain HTTP only for a development loopback endpoint', () => {
    setNodeEnv('development')

    for (const endpoint of [
      'http://localhost:9000',
      'http://127.0.0.1:9000',
      'http://[::1]:9000',
    ]) {
      process.env.AWS_ENDPOINT_URL_S3 = endpoint
      expect(getStorageConfig().endpoint).toBe(endpoint)
    }
  })

  it('rejects plain HTTP for a remote endpoint outside production', () => {
    setNodeEnv('development')
    process.env.AWS_ENDPOINT_URL_S3 = 'http://storage.example.test'

    expect(() => getStorageConfig()).toThrow('AWS_ENDPOINT_URL_S3 muss HTTPS verwenden.')
  })
})
