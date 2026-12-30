import { Badge as RadixBadge } from '@radix-ui/themes'
import type { ComponentProps } from 'react'
import { familyOf, type Role } from '../roles'

type RadixBadgeProps = ComponentProps<typeof RadixBadge>

/** The Badge's narrowed public API (see the note in Button.tsx). */
export type BadgeProps = {
  variant?: Extract<RadixBadgeProps['variant'], 'solid' | 'soft' | 'surface' | 'outline'>
  size?: Extract<RadixBadgeProps['size'], '1' | '2' | '3'>
  color?: Role
  radius?: RadixBadgeProps['radius']
  children?: React.ReactNode
}

export function Badge({
  variant = 'soft',
  size = '1',
  color = 'primary',
  radius,
  children,
}: BadgeProps) {
  return (
    <RadixBadge variant={variant} size={size} color={familyOf(color)} radius={radius}>
      {children}
    </RadixBadge>
  )
}
