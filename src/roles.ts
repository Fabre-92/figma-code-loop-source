import rolesJson from '../tokens/roles.json'
import type { Button as RadixButton } from '@radix-ui/themes'
import type { ComponentProps } from 'react'

/**
 * Roles de color: nombres propios (primary, danger…) que apuntan a una familia de Radix.
 * La fuente es tokens/roles.json: cambiar el tono de un rol = cambiar una línea de ese archivo.
 * El tipo `Role` se DERIVA de sus claves, así que añadir o quitar un rol cambia la API de los
 * componentes sin tocar más código.
 */
export type Role = keyof typeof rolesJson
export const ROLES = Object.keys(rolesJson) as Role[]

type RadixColor = NonNullable<ComponentProps<typeof RadixButton>['color']>

/** Familia de Radix que pinta un rol. (El parser valida que cada familia exista.) */
export const familyOf = (role: Role) => rolesJson[role] as RadixColor
