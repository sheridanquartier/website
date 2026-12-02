import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAdminAccessFromProfile } from '@/lib/auth/admin'
import { getNeonAuth } from '@/lib/auth/neon'
import { COMMUNITIES } from '@/lib/constants'
import { getUserProfile } from '@/lib/db/repositories/users'
import AdminShell from './_components/AdminShell'

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session } = await getNeonAuth().getSession()
  const user = session?.user

  if (!user) {
    redirect('/admin/login')
  }

  // A valid Neon session alone is insufficient. Authorization comes from the
  // server-side profile keyed by the Neon Auth user id.
  const profile = await getUserProfile(user.id)
  const access = getAdminAccessFromProfile(profile)

  if (!access.role) {
    redirect('/admin/login')
  }

  const roleLabel = access.isSuperadmin ? 'Superadmin' : 'Community-Admin'
  const communityLabel = access.isSuperadmin
    ? 'Alle Gemeinschaften'
    : access.community
      ? COMMUNITIES[access.community].name
      : 'Keine Gemeinschaft'

  return (
    <AdminShell roleLabel={roleLabel} communityLabel={communityLabel}>
      {children}
    </AdminShell>
  )
}
