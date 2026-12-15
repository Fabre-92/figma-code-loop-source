# figma-code-loop-source

Repo de origen (código) de **Figma ⇄ Código**: un loop cerrado código → Figma → código para un design system basado en [Radix Themes](https://github.com/radix-ui/themes).

- `src/tokens.css` — contrato de tokens (`--ds-*`) conectado a Radix. Es el único archivo que el sync Figma→código edita, siempre mediante PR.
- `src/components/` — wrappers finos de `Button` y `Badge` con una API acotada (variant, size, color, radius).
- `scripts/build-tokens.mjs` — parser: `tokens.css` + escala de Radix → `tokens/tokens.json` (DTCG con extensión `codeloop`). Ejecutar con `npm run tokens`.
- `tokens/tokens.json` — manifest de tokens compartido con el plugin de Figma. Incluye las 31 escalas de color de Radix (hex sRGB, modos light/dark; las 6 neutras marcadas con `neutral: true`).
- `src/App.tsx` — página de referencia visual con la matriz completa de variantes.

## Desarrollo

Requiere Node 20+.

```bash
npm install
npm run dev
```

Proyecto en construcción: repo del plugin de Figma en `figma-code-loop-plugin` (próximamente).
