# figma-code-loop-source

Repo de origen (código) de **Figma ⇄ Código**: un loop cerrado código → Figma → código para un design system basado en [Radix Themes](https://github.com/radix-ui/themes).

- `src/tokens.css` — contrato de tokens (`--ds-*`) conectado a Radix. Es el único archivo que el sync Figma→código edita, siempre mediante PR.
- `src/components/` — wrappers finos de `Button` y `Badge` con una API acotada (variant, size, color, radius).
- `scripts/build-tokens.mjs` — parser: `tokens.css` + escala de Radix → `tokens/tokens.json` (DTCG con extensión `codeloop`). Ejecutar con `npm run tokens`.
- `tokens/roles.json` — **roles de color** (`primary → indigo`, `danger → crimson`…). Fuente única: la leen los componentes (`src/roles.ts`, el tipo `Role` se deriva de sus claves), el parser (que valida que cada familia exista) y, en el sync inverso, el PR editará una línea de este archivo. La prop `color` de `Button` y `Badge` es un rol, no una familia de Radix.
- La sección `typography` de `tokens/tokens.json` sale de `typography.css` de Radix (tamaños 12–60 px, interlineados de texto y heading, espaciado en em y pesos): el plugin la convierte en variables y estilos de texto en Figma (solo Inter).
- `descriptors/badge.json` — descriptor del Badge: sin altura fija (la dictan padding e interlineado), 4 variantes (solid, soft, surface, outline); surface y outline llevan borde de 1px.
- `descriptors/button.json` — **descriptor del Button**: su API (variant, size, state, color), con estados default/hover/pressed/disabled/focus (cada estado solo declara lo que cambia) y limitado a los roles neutral y primary por ahora (`props.color.only`) y qué variable gobierna cada propiedad visual (relleno, texto, radio, altura, padding). Lo lee el generador del plugin para construir el component set en Figma. `color` es `@roles`: una variante por cada rol activo.
- `tokens/tokens.json` — manifest de tokens compartido con el plugin de Figma. Incluye las 31 escalas de color de Radix (hex sRGB, modos light/dark; las 6 neutras marcadas con `neutral: true`): los pasos `1…12`, la escala alfa `a1…a12` (hex de 8 dígitos) y `contrast`, el color del texto sobre el paso 9 (un solo valor, igual en light y dark). 806 tokens de color en total.
- `src/App.tsx` — página de referencia visual con la matriz completa de variantes.

## Desarrollo

Requiere Node 20+.

```bash
npm install
npm run dev
```

Proyecto en construcción: repo del plugin de Figma en `figma-code-loop-plugin` (próximamente).
