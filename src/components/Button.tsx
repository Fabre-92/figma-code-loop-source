import { Button as RadixButton } from '@radix-ui/themes'
import type { ComponentProps } from 'react'
import { familyOf, type Role } from '../roles'

type RadixButtonProps = ComponentProps<typeof RadixButton>

/**
 * API pública acotada del Button.
 * Estas cuatro props (+ children) son el "contrato" que el generador de
 * Figma convertirá en variant properties. `color` es un ROL (primary, danger…),
 * no una familia de Radix: ver src/roles.ts. Todo lo demás de Radix queda fuera
 * a propósito: el código es dueño de la estructura.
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
