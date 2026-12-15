import { Button as RadixButton } from '@radix-ui/themes'
import type { ComponentProps } from 'react'

type RadixButtonProps = ComponentProps<typeof RadixButton>

/**
 * API pública acotada del Button.
 * Estas cuatro props (+ children) son el "contrato" que el generador de
 * Figma convertirá en variant properties. Todo lo demás de Radix queda fuera
 * a propósito: el código es dueño de la estructura.
 */
export type ButtonProps = {
  variant?: Extract<RadixButtonProps['variant'], 'solid' | 'soft' | 'surface' | 'outline' | 'ghost'>
  size?: Extract<RadixButtonProps['size'], '1' | '2' | '3'>
  color?: Extract<RadixButtonProps['color'], 'indigo' | 'crimson' | 'green' | 'gray'>
  radius?: RadixButtonProps['radius']
  children?: React.ReactNode
}

export function Button({
  variant = 'solid',
  size = '2',
  color = 'indigo',
  radius,
  children,
}: ButtonProps) {
  return (
    <RadixButton variant={variant} size={size} color={color} radius={radius}>
      {children}
    </RadixButton>
  )
}
