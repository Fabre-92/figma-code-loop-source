# figma-code-loop-source

Source (code) repository of **Figma ⇄ Code**: a closed code → Figma → code loop for a design system based on [Radix Themes](https://github.com/radix-ui/themes). The Figma plugin lives in [figma-code-loop-plugin](https://github.com/Fabre-92/figma-code-loop-plugin).

| Path | What it is |
|---|---|
| `src/tokens.css` | Token contract (`--ds-*`) connected to Radix. The Figma → code sync edits it, always through a PR. |
| `tokens/roles.json` | **Color roles** (`primary → indigo`, `danger → crimson`…). Single source: read by the components (the `Role` type is derived from its keys), by the token parser and edited by the sync. |
| `tokens/tokens.json` | Token manifest shared with the plugin (DTCG with a `codeloop` extension): the 31 Radix color scales in light and dark, radius, scaling, typography and roles. Generated: do not edit by hand. |
| `scripts/build-tokens.mjs` | Builds the manifest from `tokens.css`, `roles.json` and the Radix scales. Run with `npm run tokens`. |
| `descriptors/*.json` | One per component (37): its variants and which variable drives each visual property. The plugin builds the Figma component sets from them. |
| `src/components/` | Thin `Button` and `Badge` wrappers with a narrowed API. |
| `src/App.tsx` | Visual reference page with the full variant matrix of those two. |

## Development

Requires Node 20+.

```bash
npm install
npm run dev
```
