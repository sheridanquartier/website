'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

interface ActiveNavLinkProps {
  href: string
  children: ReactNode
  className?: string
  activeClassName?: string
  exact?: boolean
  onClick?: () => void
}

export default function ActiveNavLink({
  href,
  children,
  className = '',
  activeClassName = '',
  exact = false,
  onClick,
}: ActiveNavLinkProps) {
  const pathname = usePathname()
  const isActive = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`${className} ${isActive ? activeClassName : ''}`.trim()}
    >
      {children}
    </Link>
  )
}
