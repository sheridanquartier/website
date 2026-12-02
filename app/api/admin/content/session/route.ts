import { NextResponse } from 'next/server'
import { requireAdmin } from '@/app/api/admin/_shared/auth'

export async function GET() {
  const auth = await requireAdmin()

  if (!auth.ok) {
    return auth.response
  }

  return NextResponse.json({
    role: auth.actor.access.role,
    community: auth.actor.access.community,
    isCommunityAdmin: auth.actor.access.isCommunityAdmin,
    isSuperadmin: auth.actor.access.isSuperadmin,
  })
}
