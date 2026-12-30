import rolesJson from '../tokens/roles.json'
import type { Button as RadixButton } from '@radix-ui/themes'
import type { ComponentProps } from 'react'

/**
 * Color roles: your own names (primary, danger…) pointing to a Radix family.
 * The source is tokens/roles.json: changing a role's hue = changing one line of that file.
 * The `Role` type is DERIVED from its keys, so adding or removing a role changes the
 * components' API without touching any other code.
 */
export type Role = keyof typeof rolesJson
export const ROLES = Object.keys(rolesJson) as Role[]

type RadixColor = NonNullable<ComponentProps<typeof RadixButton>['color']>

/** Radix family that paints a role. (The parser validates that each family exists.) */
export const familyOf = (role: Role) => rolesJson[role] as RadixColor
