import { getAdminAccessFromProfile, type AdminAccess } from '@/lib/auth/admin'
import { getInternalOwner, getInternalSession } from '@/lib/auth/internal'
import { auth } from '@/lib/auth/neon'
import { sanitizePathSegment } from '@/lib/security/imageValidation'
import { assertServerOnly } from '@/lib/security/serverOnly'
import { ADMIN_OBJECT_PREFIX, INTERNAL_OBJECT_PREFIX } from './fileUrl'

assertServerOnly('lib/storage/access')

export type StorageActor =
  | {
      kind: 'resident'
      ownerId: string
      ownerSegment: string
      namespace: typeof INTERNAL_OBJECT_PREFIX
    }
  | {
      kind: 'admin'
      userId: string
      ownerSegment: string
      namespace: typeof ADMIN_OBJECT_PREFIX
      access: AdminAccess
    }

export type StorageActorResult =
  | { ok: true; actor: StorageActor }
  | { ok: false; reason: 'unauthenticated' | 'server_error' }

async function resolveAdminActor(): Promise<StorageActor | null> {
  const { data } = await auth.getSession()
  const user = data?.user

  if (!user?.id) {
    return null
  }

  // Import the database repository lazily: resident-only requests must not
  // initialize the database pool or depend on admin profile infrastructure.
  const { getUserProfile } = await import('@/lib/db/repositories/users')
  const profile = await getUserProfile(user.id)
  const access = getAdminAccessFromProfile(profile)

  if (!access.role) {
    return null
  }

  return {
    kind: 'admin',
    userId: user.id,
    ownerSegment: sanitizePathSegment(user.id),
    namespace: ADMIN_OBJECT_PREFIX,
    access,
  }
}

async function resolveResidentActor(): Promise<StorageActor | null> {
  const session = await getInternalSession()
  const ownerId = await getInternalOwner()

  if (!session || !ownerId) {
    return null
  }

  return {
    kind: 'resident',
    ownerId,
    ownerSegment: sanitizePathSegment(ownerId),
    namespace: INTERNAL_OBJECT_PREFIX,
  }
}

/**
 * Resolves the storage actor behind a request.
 *
 * An explicit Neon admin profile takes precedence so admin operations always
 * use the admin namespace and never the resident owner cookie. Resident auth
 * remains the fallback and is unchanged for non-admin users.
 *
 * Missing sessions are reported as unauthenticated. Unexpected auth/config/db
 * failures are reported as server errors without including error details.
 */
export async function resolveStorageActor(): Promise<StorageActorResult> {
  let hadUnexpectedFailure = false

  try {
    const admin = await resolveAdminActor()
    if (admin) {
      return { ok: true, actor: admin }
    }
  } catch {
    hadUnexpectedFailure = true
  }

  try {
    const resident = await resolveResidentActor()
    if (resident) {
      return { ok: true, actor: resident }
    }
  } catch {
    hadUnexpectedFailure = true
  }

  if (hadUnexpectedFailure) {
    console.error('[storage-auth] authentication lookup failed')
    return { ok: false, reason: 'server_error' }
  }

  return { ok: false, reason: 'unauthenticated' }
}

export function getStorageActorOwnershipPrefix(actor: StorageActor): string {
  return `${actor.namespace}/${actor.ownerSegment}/`
}
