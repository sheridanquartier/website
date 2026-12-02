import { S3Client } from '@aws-sdk/client-s3'
import { assertServerOnly } from '@/lib/security/serverOnly'
import { getStorageConfig } from './config'

assertServerOnly('lib/storage/client')

const globalForStorage = globalThis as typeof globalThis & {
  __quartierS3Client?: S3Client
}

/**
 * Returns the process-wide S3 client. The client is only created after the
 * server-only environment has been validated and is never exposed to browser
 * code.
 */
export function getS3Client(): S3Client {
  if (!globalForStorage.__quartierS3Client) {
    const { region, endpoint, credentials, forcePathStyle } = getStorageConfig()

    globalForStorage.__quartierS3Client = new S3Client({
      region,
      endpoint,
      credentials,
      forcePathStyle,
    })
  }

  return globalForStorage.__quartierS3Client
}
