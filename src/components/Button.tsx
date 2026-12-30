import { Button as RadixButton } from '@radix-ui/themes'
import type { ComponentProps } from 'react'
import { familyOf, type Role } from '../roles'

type RadixButtonProps = ComponentProps<typeof RadixButton>

/**
 * The Button's narrowed public API.
 * These four props (+ children) are the "contract" the Figma generator
 * turns into variant properties. `color` is a ROLE (primary, danger…),
 * not a Radix family: see src/roles.ts. Everything else in Radix is left out
 * on purpose: the code owns the structure.
 */
export type ButtonProps = {
  variant?: Extract<RadixButtonProps['variant'], 'solid' | 'soft' | 'surface' | 'outline' | 'ghost'>
  size?: Extract<RadixButtonProps['size'], '1' | '2' | '3'>
  color?: Role
  radius?: RadixButtonProps['radius']
  children?: React.ReactNode
}

export function Button({
  variant = 'solid',
  size = '2',
  color = 'primary',
  radius,
  children,
}: ButtonProps) {
  return (
    <RadixButton variant={variant} size={size} color={familyOf(color)} radius={radius}>
      {children}
    </RadixButton>
  )
}
