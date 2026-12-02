import { Readable } from 'node:stream'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  type GetObjectCommandOutput,
} from '@aws-sdk/client-s3'
import { assertServerOnly } from '@/lib/security/serverOnly'
import { getS3Client } from './client'
import { UPLOADS_BUCKET } from './config'

assertServerOnly('lib/storage/imageStorage')

export interface PutImageObjectInput {
  key: string
  body: Uint8Array
  contentType: string
}

/**
 * Stores an image in the private uploads bucket. No ACL is set, so the object
 * keeps the private bucket default and cannot be fetched without the
 * authenticated file route.
 */
export async function putImageObject(input: PutImageObjectInput): Promise<void> {
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
      ContentLength: input.body.byteLength,
      CacheControl: 'private, no-store',
    })
  )
}

export async function getImageObject(key: string): Promise<GetObjectCommandOutput> {
  return await getS3Client().send(
    new GetObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
    })
  )
}

export async function deleteImageObject(key: string): Promise<void> {
  await getS3Client().send(
    new DeleteObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
    })
  )
}

/**
 * Converts the S3 response body into a web stream without buffering the whole
 * object in memory.
 */
export function toWebStream(body: unknown): ReadableStream<Uint8Array> | null {
  if (!body) {
    return null
  }

  const sdkStream = body as { transformToWebStream?: () => ReadableStream<Uint8Array> }
  if (typeof sdkStream.transformToWebStream === 'function') {
    return sdkStream.transformToWebStream()
  }

  if (body instanceof Readable) {
    return Readable.toWeb(body) as ReadableStream<Uint8Array>
  }

  if (body instanceof Uint8Array) {
    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(body)
        controller.close()
      },
    })
  }

  return null
}
