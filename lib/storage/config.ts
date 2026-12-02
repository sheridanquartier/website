import { assertServerOnly } from '@/lib/security/serverOnly'

assertServerOnly('lib/storage/config')

/**
 * Neon Object Storage bucket. The bucket is private; objects are only served
 * through the authenticated /api/files route.
 */
export const UPLOADS_BUCKET = 'uploads'

export interface StorageConfig {
  bucket: typeof UPLOADS_BUCKET
  region: string
  endpoint: string
  credentials: {
    accessKeyId: string
    secretAccessKey: string
  }
  forcePathStyle: boolean
}

const REQUIRED_ENV_KEYS = [
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'AWS_ENDPOINT_URL_S3',
  'AWS_REGION',
] as const

type RequiredEnvKey = (typeof REQUIRED_ENV_KEYS)[number]

function readRequiredEnv(name: RequiredEnvKey): string {
  const value = process.env[name]?.trim()

  if (!value) {
    throw new Error(`Storage-Konfiguration unvollständig: ${name} ist nicht gesetzt.`)
  }

  return value
}

/**
 * Plain HTTP is only acceptable for a local development loopback endpoint.
 * Remote plaintext storage traffic is rejected in every environment and HTTPS
 * is mandatory in production.
 */
function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase()

  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '[::1]' ||
    normalized === '::1'
  )
}

function assertSecureProtocol(url: URL, envName: string): void {
  if (url.protocol === 'https:') {
    return
  }

  if (
    url.protocol === 'http:' &&
    process.env.NODE_ENV !== 'production' &&
    isLoopbackHostname(url.hostname)
  ) {
    return
  }

  throw new Error(
    `Storage-Konfiguration ungültig: ${envName} muss HTTPS verwenden.`,
  )
}

function readEndpoint(): string {
  const endpoint = readRequiredEnv('AWS_ENDPOINT_URL_S3')

  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    throw new Error('Storage-Konfiguration ungültig: AWS_ENDPOINT_URL_S3 ist keine URL.')
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Storage-Konfiguration ungültig: AWS_ENDPOINT_URL_S3 muss HTTP(S) verwenden.')
  }

  assertSecureProtocol(url, 'AWS_ENDPOINT_URL_S3')

  return endpoint
}

/**
 * Reads and validates the server-only S3 configuration on demand. Credentials
 * are never cached in a client-visible module and are only handed to the
 * server-side S3 client.
 */
export function getStorageConfig(): StorageConfig {
  return {
    bucket: UPLOADS_BUCKET,
    region: readRequiredEnv('AWS_REGION'),
    endpoint: readEndpoint(),
    credentials: {
      accessKeyId: readRequiredEnv('AWS_ACCESS_KEY_ID'),
      secretAccessKey: readRequiredEnv('AWS_SECRET_ACCESS_KEY'),
    },
    // The Neon branch endpoint certificate only covers the path-style host at
    // runtime, so virtual-host bucket addressing fails TLS with this endpoint.
    forcePathStyle: true,
  }
}
