// Parser de tokens: CSS custom properties -> tokens.json (DTCG + extensión "codeloop").
//
// Dos fuentes, dos papeles:
//  1) src/tokens.css            -> tokens EDITABLES (--ds-*). Figma puede cambiarlos (vía PR).
//  2) Radix radius.css          -> la ESCALA (--radius-1..6): fórmulas calc(Npx * scaling * factor).
//                                  Se guardan como DERIVADOS: valor resuelto + fórmula.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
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

/** Las 6 escalas neutras de Radix (el resto son tonos). */
export const NEUTRALS = ['gray', 'mauve', 'slate', 'sage', 'olive', 'sand']

/**
 * Lee las escalas 1-12 de @radix-ui/colors. Por familia hay <f>.css (light) y <f>-dark.css (dark).
 * Solo se toma el hex sRGB: el bloque `@supports (color: color(display-p3 …))` se descarta
 * porque Figma Variables guarda RGBA sRGB.
 */
export function readColorScales(colorsDir, themesColorsDir) {
  const hexSteps = (css, family, label) => {
    const srgb = css.split('@supports')[0] // lo que va antes del bloque p3
    const steps = {}
    for (const m of srgb.matchAll(new RegExp(`--${family}-(\\d+):\\s*(#[0-9a-fA-F]{6,8})\\s*;`, 'g'))) steps[m[1]] = m[2].toLowerCase()
    for (let n = 1; n <= 12; n++)
      if (!steps[n]) throw new Error(`Falta ${family}-${n} (${label}) en @radix-ui/colors: ¿cambió su formato?`)
    return steps
  }
  // Escalas alfa (--indigo-a1…a12) en el bloque sRGB. Radix escribe #RRGGBBAA, pero si el alfa es opaco
  // (FF) omite esos dos dígitos y deja #RRGGBB (p. ej. --amber-a11): se normaliza siempre a 8 dígitos.
  const alphaSteps = (css, family, label) => {
    const srgb = css.split('@supports')[0]
    const steps = {}
    for (const m of srgb.matchAll(new RegExp(`--${family}-a(\\d+):\\s*(#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?)\\s*;`, 'g')))
      steps[m[1]] = (m[2].length === 7 ? m[2] + 'ff' : m[2]).toLowerCase()
    for (let n = 1; n <= 12; n++)
      if (!steps[n]) throw new Error(`Falta ${family}-a${n} (${label}) en @radix-ui/colors: ¿cambió su formato?`)
    return steps
  }
  // --<family>-contrast vive en Radix Themes (no en @radix-ui/colors): un solo valor, igual en light y dark.
  const contrastOf = (family) => {
    const css = readFileSync(`${themesColorsDir}/${family}.css`, 'utf8')
    const m = new RegExp(`--${family}-contrast:\\s*([^;]+);`).exec(css)
    if (!m) throw new Error(`Falta --${family}-contrast en Radix Themes: ¿cambió su formato?`)
    const v = m[1].trim().toLowerCase()
    if (v === 'white') return '#ffffff'
    if (/^#[0-9a-f]{6}$/.test(v)) return v
    throw new Error(`--${family}-contrast tiene un valor que no sé leer: "${v}"`)
  }
  // --<family>-surface: fondo translúcido de la variante surface. Vive en Radix Themes, una vez en el bloque
  // light y otra en el dark (siempre hex de 8 dígitos; el p3 de después se ignora, como en el resto).
  const surfaceOf = (family) => {
    const css = readFileSync(`${themesColorsDir}/${family}.css`, 'utf8')
    const hexes = [...css.matchAll(new RegExp(`--${family}-surface:\\s*(#[0-9a-fA-F]{8})\\s*;`, 'g'))].map((m) => m[1].toLowerCase())
    if (hexes.length !== 2) throw new Error(`--${family}-surface: esperaba 2 valores hex (light y dark) en Radix Themes y hay ${hexes.length}: ¿cambió su formato?`)
    return { light: hexes[0], dark: hexes[1] }
  }
  const families = readdirSync(colorsDir)
    .map((f) => /^([a-z]+)\.css$/.exec(f)?.[1])
    .filter((f) => f && existsSync(`${colorsDir}/${f}-dark.css`))
    .sort()
  if (families.length === 0) throw new Error(`No se encontraron escalas de color en ${colorsDir}`)
  const scales = {}
  for (const f of families) {
    scales[f] = {
      light: hexSteps(readFileSync(`${colorsDir}/${f}.css`, 'utf8'), f, 'light'),
      dark: hexSteps(readFileSync(`${colorsDir}/${f}-dark.css`, 'utf8'), f, 'dark'),
      alpha: {
        light: alphaSteps(readFileSync(`${colorsDir}/${f}-alpha.css`, 'utf8'), f, 'alfa light'),
        dark: alphaSteps(readFileSync(`${colorsDir}/${f}-dark-alpha.css`, 'utf8'), f, 'alfa dark'),
      },
      contrast: contrastOf(f),
      surface: surfaceOf(f),
    }
  }
  return scales
}

/** Mismo patrón que en el plugin: el rol pasa a ser un grupo de variables ("primary/9"). */
export const ROLE_NAME_RE = /^[a-z][a-z0-9-]{0,29}$/

/** Sección `typography` del manifest: cada token con su variable CSS de Radix (solo lectura: sale de Radix, no de Figma). */
function typographySection(t) {
  const leaf = (type, value, cssVar, extra = {}) => ({ $type: type, $value: value, $extensions: { codeloop: { cssVar, editable: false, ...extra } } })
  const group = (name, cssName, type, fmt, extra = () => ({})) =>
    Object.fromEntries(Object.entries(t[name]).map(([k, v]) => [k, leaf(type, fmt(v), `--${cssName}-${k}`, extra(v))]))
  return {
    fontSize: group('fontSize', 'font-size', 'dimension', (v) => `${v.value}px`, (v) => ({ formula: { basePx: v.basePx, multiply: ['scaling'] } })),
    lineHeight: group('lineHeight', 'line-height', 'dimension', (v) => `${v.value}px`, (v) => ({ formula: { basePx: v.basePx, multiply: ['scaling'] } })),
    headingLineHeight: group('headingLineHeight', 'heading-line-height', 'dimension', (v) => `${v.value}px`, (v) => ({ formula: { basePx: v.basePx, multiply: ['scaling'] } })),
    letterSpacing: Object.fromEntries(Object.entries(t.letterSpacing).map(([k, v]) => [k, leaf('number', v, `--letter-spacing-${k}`, { unit: 'em' })])),
    fontWeight: Object.fromEntries(Object.entries(t.fontWeight).map(([k, v]) => [k, leaf('number', v, `--font-weight-${k}`)])),
  }
}

/**
 * Tipografía de Radix (typography.css): tamaños, interlineados (texto y heading), espaciado entre letras y pesos.
 * Los px ya llevan el --scaling aplicado (como radius); el espaciado se guarda en em tal cual lo define Radix.
 */
export function readTypography(typographyCss, scaling) {
  const px = (name) => {
    const out = {}
    const re = new RegExp(`(?<![\\w-])--${name}-(\\d):\\s*calc\\(\\s*([\\d.]+)px\\s*\\*\\s*var\\(--scaling\\)\\s*\\)`, 'g')
    for (const m of typographyCss.matchAll(re)) out[m[1]] = { basePx: Number(m[2]), value: Math.round(Number(m[2]) * scaling * 100) / 100 }
    return out
  }
  const em = {}
  for (const m of typographyCss.matchAll(/(?<![\w-])--letter-spacing-(\d):\s*(-?[\d.]+)em\s*;/g)) em[m[1]] = Number(m[2])
  const weights = {}
  for (const m of typographyCss.matchAll(/(?<![\w-])--font-weight-(light|regular|medium|bold):\s*(\d+)\s*;/g)) weights[m[1]] = Number(m[2])
  const t = { fontSize: px('font-size'), lineHeight: px('line-height'), headingLineHeight: px('heading-line-height'), letterSpacing: em, fontWeight: weights }
  for (const [k, v] of Object.entries(t)) {
    const want = k === 'fontWeight' ? 4 : 9
    if (Object.keys(v).length !== want) throw new Error(`Tipografía: esperaba ${want} valores de ${k} en typography.css y hay ${Object.keys(v).length} (¿cambió el formato de Radix?)`)
  }
  return t
}

export function buildTokens({ ownCss, radixRadiusCss, colorScales = {}, roles = {}, typographyCss }) {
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

  const color = {}
  for (const [family, { light, dark, alpha, contrast, surface }] of Object.entries(colorScales)) {
    color[family] = {}
    for (let n = 1; n <= 12; n++) {
      color[family][n] = {
        $type: 'color',
        $value: light[n], // por defecto = light; el valor de cada modo va explícito abajo
        $extensions: {
          codeloop: {
            cssVar: `--${family}-${n}`,
            editable: false, // la paleta es de Radix; el código manda
            modes: { light: light[n], dark: dark[n] },
            ...(NEUTRALS.includes(family) ? { neutral: true } : {}),
          },
        },
      }
    }
    // Escala alfa: Radix la usa para fondos translúcidos (p. ej. el fondo de la variante soft = a3).
    if (alpha) {
      for (let n = 1; n <= 12; n++) {
        color[family][`a${n}`] = {
          $type: 'color',
          $value: alpha.light[n],
          $extensions: {
            codeloop: {
              cssVar: `--${family}-a${n}`,
              editable: false,
              modes: { light: alpha.light[n], dark: alpha.dark[n] },
              ...(NEUTRALS.includes(family) ? { neutral: true } : {}),
            },
          },
        }
      }
    }
    // Fondo de la variante surface (translúcido; distinto en light y dark).
    if (surface) {
      color[family].surface = {
        $type: 'color',
        $value: surface.light,
        $extensions: {
          codeloop: {
            cssVar: `--${family}-surface`,
            editable: false,
            modes: { light: surface.light, dark: surface.dark },
            ...(NEUTRALS.includes(family) ? { neutral: true } : {}),
          },
        },
      }
    }
    // Color del texto sobre el paso 9 (variante solid). Radix lo define una sola vez: vale para light y dark.
    if (contrast) {
      color[family].contrast = {
        $type: 'color',
        $value: contrast,
        $extensions: {
          codeloop: {
            cssVar: `--${family}-contrast`,
            editable: false,
            modes: { light: contrast, dark: contrast },
            ...(NEUTRALS.includes(family) ? { neutral: true } : {}),
          },
        },
      }
    }
  }

  // Roles (tokens/roles.json): nombre propio -> familia. Se validan contra las escalas que existen.
  const rolesOut = {}
  for (const [name, family] of Object.entries(roles)) {
    if (!ROLE_NAME_RE.test(name)) throw new Error(`Nombre de rol no válido en roles.json: "${name}"`)
    if (Object.keys(color).length && !color[family])
      throw new Error(`El rol "${name}" apunta a "${family}", que no es una familia de color de Radix`)
    rolesOut[name] = {
      $type: 'string',
      $value: family,
      $description: `Familia de color que pinta el rol "${name}".`,
      $extensions: { codeloop: { file: 'tokens/roles.json', editable: true } },
    }
  }

  return {
    radius,
    ...(typographyCss ? { typography: typographySection(readTypography(typographyCss, scaling)) } : {}),
    ...(Object.keys(color).length ? { color } : {}),
    ...(Object.keys(rolesOut).length ? { roles: rolesOut } : {}),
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
    roles: JSON.parse(readFileSync('tokens/roles.json', 'utf8')),
    typographyCss: readFileSync(`${radixDir}src/styles/tokens/typography.css`, 'utf8'),
    colorScales: readColorScales(
      createRequire(`${radixDir}package.json`).resolve('@radix-ui/colors/package.json').replace(/package\.json$/, ''),
      `${radixDir}src/styles/tokens/colors`,
    ),
  })
  writeFileSync('tokens/tokens.json', JSON.stringify(tokens, null, 2) + '\n')
  console.log('✓ tokens/tokens.json generado')
}
