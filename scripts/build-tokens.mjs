// Parser de tokens: CSS custom properties -> tokens.json (DTCG + extensión "codeloop").
//
// Dos fuentes, dos papeles:
//  1) src/tokens.css            -> tokens EDITABLES (--ds-*). Figma puede cambiarlos (vía PR).
//  2) Radix radius.css          -> la ESCALA (--radius-1..6): fórmulas calc(Npx * scaling * factor).
//                                  Se guardan como DERIVADOS: valor resuelto + fórmula.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const round = (n) => Math.round(n * 10000) / 10000

/** Lee `--nombre: valor;` de un bloque de CSS. Devuelve Map(nombre -> valor crudo). */
export function readCustomProps(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '') // fuera comentarios
  const props = new Map()
  for (const m of clean.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) props.set(m[1], m[2].trim())
  return props
}

/** Lee la escala de radius de Radix: --radius-N: calc(Xpx * var(--scaling) * var(--radius-factor)). */
export function readRadiusScale(radixRadiusCss) {
  const scale = []
  const re = /(--radius-(\d)):\s*calc\(\s*([\d.]+)px\s*\*\s*var\(--scaling\)\s*\*\s*var\(--radius-factor\)\s*\)/g
  for (const m of radixRadiusCss.matchAll(re)) scale.push({ cssVar: m[1], step: m[2], basePx: Number(m[3]) })
  if (scale.length === 0) throw new Error('No se encontró la escala --radius-N en el CSS de Radix (¿cambió su formato?)')
  return scale
}

export function buildTokens({ ownCss, radixRadiusCss }) {
  const own = readCustomProps(ownCss)
  const num = (name) => {
    const v = Number(own.get(name))
    if (!Number.isFinite(v)) throw new Error(`${name} no está definido como número en tokens.css`)
    return v
  }
  const factor = num('--ds-radius-factor')
  const scaling = num('--ds-scaling')

  const radius = {
    factor: {
      $type: 'number',
      $value: factor,
      $description: 'Multiplicador global de la escala de radius (0 = recto).',
      $extensions: { codeloop: { cssVar: '--ds-radius-factor', file: 'src/tokens.css', editable: true } },
    },
  }
  for (const { cssVar, step, basePx } of readRadiusScale(radixRadiusCss)) {
    radius[step] = {
      $type: 'dimension',
      $value: `${round(basePx * scaling * factor)}px`,
      $extensions: {
        codeloop: {
          cssVar,
          editable: false,
          derivedFrom: ['radius.factor', 'scaling'],
          // Fórmula para que el plugin recalcule en Figma: basePx * scaling * radius.factor
          formula: { basePx, multiply: ['scaling', 'radius.factor'] },
        },
      },
    }
  }

  return {
    radius,
    scaling: {
      $type: 'number',
      $value: scaling,
      $description: 'Multiplicador global de espacio y tipografía (1 = 100%).',
      $extensions: { codeloop: { cssVar: '--ds-scaling', file: 'src/tokens.css', editable: true } },
    },
  }
}

// --- CLI ---
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const require = createRequire(import.meta.url)
  const radixDir = require.resolve('@radix-ui/themes/package.json').replace(/package\.json$/, '')
  const tokens = buildTokens({
    ownCss: readFileSync('src/tokens.css', 'utf8'),
    radixRadiusCss: readFileSync(`${radixDir}src/styles/tokens/radius.css`, 'utf8'),
  })
  writeFileSync('tokens/tokens.json', JSON.stringify(tokens, null, 2) + '\n')
  console.log('✓ tokens/tokens.json generado')
}
