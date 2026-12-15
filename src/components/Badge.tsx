import { Badge as RadixBadge } from '@radix-ui/themes'
import type { ComponentProps } from 'react'

type RadixBadgeProps = ComponentProps<typeof RadixBadge>

/** API pública acotada del Badge (ver nota en Button.tsx). */
export type BadgeProps = {
  variant?: Extract<RadixBadgeProps['variant'], 'solid' | 'soft' | 'surface' | 'outline'>
  size?: Extract<RadixBadgeProps['size'], '1' | '2' | '3'>
  color?: Extract<RadixBadgeProps['color'], 'indigo' | 'crimson' | 'green' | 'gray'>
  radius?: RadixBadgeProps['radius']
  children?: React.ReactNode
}

export function Badge({
  variant = 'soft',
  size = '1',
  color = 'indigo',
  radius,
  children,
}: BadgeProps) {
  return (
    <RadixBadge variant={variant} size={size} color={color} radius={radius}>
      {children}
    </RadixBadge>
  )
}
