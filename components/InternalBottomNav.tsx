'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CalendarDays,
  ClipboardList,
  DoorOpen,
  LayoutDashboard,
  Lightbulb,
  Package,
  type LucideIcon,
} from 'lucide-react'

interface InternalNavItem {
  href: string
  label: string
  icon: LucideIcon
}

export const internalNavItems: InternalNavItem[] = [
  { href: '/intern/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/intern/schwarzes-brett', label: 'Schwarzes Brett', icon: ClipboardList },
  { href: '/intern/skills', label: 'Nachbarschaftshilfe', icon: Lightbulb },
  { href: '/intern/verleihpool', label: 'Verleihpool', icon: Package },
  { href: '/intern/kalender', label: 'Kalender', icon: CalendarDays },
  { href: '/intern/raumbuchungen', label: 'Räume', icon: DoorOpen },
]

function isActivePath(pathname: string, href: string) {
  if (href === '/intern/dashboard') {
    return pathname === href
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}

export default function InternalBottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-[var(--color-border)] bg-[var(--color-bg)]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Mein Quartier – Bereiche"
    >
      <ul className="mx-auto grid max-w-[34rem] grid-cols-6">
        {internalNavItems.map((item) => {
          const Icon = item.icon
          const active = isActivePath(pathname, item.href)

          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-0.5 py-1.5 text-center text-[9px] leading-[1.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus)] ${
                  active
                    ? 'font-bold text-[var(--color-primary)]'
                    : 'font-medium text-[var(--color-text-muted)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2 top-0 h-0.5 rounded-full ${
                    active ? 'bg-[var(--color-primary)]' : 'bg-transparent'
                  }`}
                />
                <Icon aria-hidden="true" className="h-[19px] w-[19px] shrink-0" strokeWidth={active ? 2.4 : 1.8} />
                <span className="max-w-full break-words">{item.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
