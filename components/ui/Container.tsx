import type { ReactNode } from 'react'

interface ContainerProps {
  children: ReactNode
  className?: string
  size?: 'default' | 'narrow'
}

const sizes = {
  default: 'max-w-[80rem]',
  narrow: 'max-w-[46rem]',
}

export default function Container({ children, className = '', size = 'default' }: ContainerProps) {
  return (
    <div className={`mx-auto w-full ${sizes[size]} px-5 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  )
}
