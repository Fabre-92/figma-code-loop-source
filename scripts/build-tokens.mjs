// Token parser: CSS custom properties -> tokens.json (DTCG + "codeloop" extension).
//
// Two sources, two roles:
//  1) src/tokens.css            -> EDITABLE tokens (--ds-*). Figma can change them (through a PR).
//  2) Radix radius.css          -> the SCALE (--radius-1..6): calc(Npx * scaling * factor) formulas.
//                                  Stored as DERIVED: resolved value + formula.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const round = (n) => Math.round(n * 10000) / 10000

/** Reads `--name: value;` from a CSS block. Returns Map(name -> raw value). */
export function readCustomProps(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '') // strip comments
  const props = new Map()
  for (const m of clean.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) props.set(m[1], m[2].trim())
  return props
}

/** Reads the Radix radius scale: --radius-N: calc(Xpx * var(--scaling) * var(--radius-factor)). */
export function readRadiusScale(radixRadiusCss) {
  const scale = []
  const re = /(--radius-(\d)):\s*calc\(\s*([\d.]+)px\s*\*\s*var\(--scaling\)\s*\*\s*var\(--radius-factor\)\s*\)/g
  for (const m of radixRadiusCss.matchAll(re)) scale.push({ cssVar: m[1], step: m[2], basePx: Number(m[3]) })
  if (scale.length === 0) throw new Error('The --radius-N scale was not found in the Radix CSS (did its format change?)')
  return scale
}

/** The 6 neutral Radix scales (the rest are hues). */
export const NEUTRALS = ['gray', 'mauve', 'slate', 'sage', 'olive', 'sand']

/**
 * Reads the 1-12 scales from @radix-ui/colors. Each family has <f>.css (light) and <f>-dark.css (dark).
 * Only the sRGB hex is taken: the `@supports (color: color(display-p3 …))` block is discarded
 * because Figma Variables store sRGB RGBA.
 */
export function readColorScales(colorsDir, themesColorsDir) {
  const hexSteps = (css, family, label) => {
    const srgb = css.split('@supports')[0] // what comes before the p3 block
    const steps = {}
    for (const m of srgb.matchAll(new RegExp(`--${family}-(\\d+):\\s*(#[0-9a-fA-F]{6,8})\\s*;`, 'g'))) steps[m[1]] = m[2].toLowerCase()
    for (let n = 1; n <= 12; n++)
      if (!steps[n]) throw new Error(`${family}-${n} (${label}) is missing in @radix-ui/colors: did its format change?`)
    return steps
  }
  // Alpha scales (--indigo-a1…a12) in the sRGB block. Radix writes #RRGGBBAA, but if the alpha is opaque
  // (FF) it drops those two digits and leaves #RRGGBB (e.g. --amber-a11): always normalized to 8 digits.
  const alphaSteps = (css, family, label) => {
    const srgb = css.split('@supports')[0]
    const steps = {}
    for (const m of srgb.matchAll(new RegExp(`--${family}-a(\\d+):\\s*(#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?)\\s*;`, 'g')))
      steps[m[1]] = (m[2].length === 7 ? m[2] + 'ff' : m[2]).toLowerCase()
    for (let n = 1; n <= 12; n++)
      if (!steps[n]) throw new Error(`${family}-a${n} (${label}) is missing in @radix-ui/colors: did its format change?`)
    return steps
  }
  // --<family>-contrast lives in Radix Themes (not in @radix-ui/colors): a single value for light and dark.
  const contrastOf = (family) => {
    const css = readFileSync(`${themesColorsDir}/${family}.css`, 'utf8')
    const m = new RegExp(`--${family}-contrast:\\s*([^;]+);`).exec(css)
    if (!m) throw new Error(`--${family}-contrast is missing in Radix Themes: did its format change?`)
    const v = m[1].trim().toLowerCase()
    if (v === 'white') return '#ffffff'
    if (/^#[0-9a-f]{6}$/.test(v)) return v
    throw new Error(`--${family}-contrast has a value this script cannot read: "${v}"`)
  }
  // --<family>-surface: translucent background of the surface variant. Lives in Radix Themes, once in the
  // light block and once in the dark one (always 8-digit hex; the later p3 is ignored, as elsewhere).
  const surfaceOf = (family) => {
    const css = readFileSync(`${themesColorsDir}/${family}.css`, 'utf8')
    const hexes = [...css.matchAll(new RegExp(`--${family}-surface:\\s*(#[0-9a-fA-F]{8})\\s*;`, 'g'))].map((m) => m[1].toLowerCase())
    if (hexes.length !== 2) throw new Error(`--${family}-surface: expected 2 hex values (light and dark) in Radix Themes and found ${hexes.length}: did its format change?`)
    return { light: hexes[0], dark: hexes[1] }
  }
  const families = readdirSync(colorsDir)
    .map((f) => /^([a-z]+)\.css$/.exec(f)?.[1])
    .filter((f) => f && existsSync(`${colorsDir}/${f}-dark.css`))
    .sort()
  if (families.length === 0) throw new Error(`No color scales found in ${colorsDir}`)
  const scales = {}
  for (const f of families) {
    scales[f] = {
      light: hexSteps(readFileSync(`${colorsDir}/${f}.css`, 'utf8'), f, 'light'),
      dark: hexSteps(readFileSync(`${colorsDir}/${f}-dark.css`, 'utf8'), f, 'dark'),
      alpha: {
        light: alphaSteps(readFileSync(`${colorsDir}/${f}-alpha.css`, 'utf8'), f, 'alpha light'),
        dark: alphaSteps(readFileSync(`${colorsDir}/${f}-dark-alpha.css`, 'utf8'), f, 'alpha dark'),
      },
      contrast: contrastOf(f),
      surface: surfaceOf(f),
    }
  }
  return scales
}

/** Same pattern as in the plugin: the role becomes a variable group ("primary/9"). */
export const ROLE_NAME_RE = /^[a-z][a-z0-9-]{0,29}$/

/** `typography` section of the manifest: each token with its Radix CSS variable (read-only: it comes from Radix, not Figma). */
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
 * Radix typography (typography.css): sizes, line heights (text and heading), letter spacing and weights.
 * The px values already include --scaling (like radius); letter spacing is stored in em as Radix defines it.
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
    if (Object.keys(v).length !== want) throw new Error(`Typography: expected ${want} values of ${k} in typography.css and found ${Object.keys(v).length} (did the Radix format change?)`)
  }
  return t
}

export function buildTokens({ ownCss, radixRadiusCss, colorScales = {}, roles = {}, typographyCss }) {
  const own = readCustomProps(ownCss)
  const num = (name) => {
    const v = Number(own.get(name))
    if (!Number.isFinite(v)) throw new Error(`${name} is not defined as a number in tokens.css`)
    return v
  }
  const factor = num('--ds-radius-factor')
  const scaling = num('--ds-scaling')

  const radius = {
    factor: {
      $type: 'number',
      $value: factor,
      $description: 'Global multiplier of the radius scale (0 = square).',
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
          // Formula so the plugin can recompute in Figma: basePx * scaling * radius.factor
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
        $value: light[n], // default = light; each mode's value is explicit below
        $extensions: {
          codeloop: {
            cssVar: `--${family}-${n}`,
            editable: false, // the palette belongs to Radix; the code rules
            modes: { light: light[n], dark: dark[n] },
            ...(NEUTRALS.includes(family) ? { neutral: true } : {}),
          },
        },
      }
    }
    // Alpha scale: Radix uses it for translucent backgrounds (e.g. the soft variant background = a3).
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
    // Background of the surface variant (translucent; different in light and dark).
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
    // Text color on step 9 (solid variant). Radix defines it once: valid for light and dark.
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

  // Roles (tokens/roles.json): your own name -> family. Validated against the existing scales.
  const rolesOut = {}
  for (const [name, family] of Object.entries(roles)) {
    if (!ROLE_NAME_RE.test(name)) throw new Error(`Invalid role name in roles.json: "${name}"`)
    if (Object.keys(color).length && !color[family])
      throw new Error(`Role "${name}" points to "${family}", which is not a Radix color family`)
    rolesOut[name] = {
      $type: 'string',
      $value: family,
      $description: `Color family that paints the "${name}" role.`,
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
      $description: 'Global multiplier for space and typography (1 = 100%).',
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
  console.log('✓ tokens/tokens.json generated')
}
