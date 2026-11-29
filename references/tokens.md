# NS Design tokens

All tokens live in `assets/ui/tokens.css`. Use them as `var(--kl-…)`.

## How the two modes differ

Text (`--kl-ink`) and outlines (`--kl-stroke`) are separate tokens. In light mode both are dark ink. In dark mode the text turns light, but the **outline stays near-black** and the surfaces become mid-tone violet, so controls read as stickers on a night page. Light outlines on a dark page look like wireframes; that is the mistake this split avoids.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--kl-paper` | `#ffffff` | `#12102a` | page background |
| `--kl-card` | `#ffffff` | `#1c1940` | cards, popovers, modal, toast, nav bars |
| `--kl-control` | `#ffffff` | `#2c2862` | buttons, inputs, select trigger, boxes, lists, tables, tab bars |
| `--kl-hover` | `#f4f3fc` | `#38337a` | hover on controls, rows and options |
| `--kl-chip` | `#f4f3fc` | `#26224f` | quiet fill: code, quiet badge, skeleton, table head |
| `--kl-knob` | `#ffffff` | `#f0efff` | switch knob, slider thumb |
| `--kl-ink` | `#1d1a4a` | `#f0efff` | text |
| `--kl-dim` | `#6e6a9c` | `#aaa6d9` | secondary text (lightest allowed for text) |
| `--kl-mute` | `#8580b0` | `#7f7bb2` | placeholders, icons, decoration only |
| `--kl-stroke` | `#1d1a4a` | `#06051a` | every ink outline and the ink shadows |
| `--kl-hair` | `#dcdaf0` | `#2f2a63` | hairline borders, dividers, row separators |
| `--kl-shadow` | `#b8b3ff` | `#3b3496` | the offset shadow tone |
| `--kl-pri` | `#8f8df7` | `#a3a1ff` | violet "on" fill: primary button, switch, checked, selected |
| `--kl-pri-hover` | `#b8b3ff` | `#bdbbff` | hover on violet fills, avatar fill |
| `--kl-pri-wash` | `#eeedff` | `#322c78` | a selected surface: choice card, list row, empty-state icon |
| `--kl-on-pri` | `#1d1a4a` | `#12102a` | text and ticks on `--kl-pri` |
| `--kl-line` | `#5a4fd8` | `#b8b6ff` | links, `<em>` in titles, list ticks |
| `--kl-acc` | `#ff5fa8` | `#ff6fb1` | pink accent: focus ring, radio dot, progress, caret, spinner |
| `--kl-on-acc` | `#1d1a4a` | `#12102a` | text on pink |
| `--kl-acc-text` | `#c0397a` | `#ff8cc2` | pink as readable text: errors, eyebrow |
| `--kl-track` | `#c9cbe0` | `#12102a` | empty switch track |
| `--kl-scrim` | ink 42% | near-black 66% | modal backdrop |
| `--kl-ok` / `--kl-bad` / `--kl-warn` | `#2fc28a` / `#ff6b78` / `#ffb547` | `#3fd49b` / `#ff7f8a` / `#ffc266` | status fills (with a stroke outline) |
| `--kl-on-status` | `#1d1a4a` | `#12102a` | text on status fills |
| `--kl-bad-text` / `--kl-ok-text` | `#c22f42` / `#187d56` | `#ff8f99` / `#5fe0ae` | status as readable text (destructive menu item) |

Contrast (checked): text on every surface 11:1 or more, dim on control 5.8:1 (dark) and 4.99:1 (light), on-pri on pri 5.6:1 (light) and 8.0:1 (dark), ink on pink 5.7:1, acc-text 5.1:1 (light) and 7.8:1 (dark), bad-text 5.6:1 and 7.6:1. **White text on pink fails (2.8:1); never do it.**

## Shape and shadow

| Token | Value | Use |
|---|---|---|
| `--kl-bw` | 3px | stroke on controls, popovers, loud cards |
| `--kl-bw-mid` | 2.5px | small parts: knobs, chips, avatars, indicators |
| `--kl-bw-thin` | 1.5px | quiet cards, dividers (in `--kl-hair`) |
| `--kl-r-sm` / `--kl-r` / `--kl-r-lg` / `--kl-r-pill` | 10 / 15 / 20 / 999px | options, small buttons / controls / cards, lists, modal / badges, chips, switch |
| `--kl-sh` | `6px 7px 0 shadow` | buttons, loud cards, popovers, modal, toast |
| `--kl-sh-sm` | `3px 4px 0 shadow` | standard cards, inputs, small buttons, tabs, lists |
| `--kl-sh-ink` | `4px 5px 0 stroke` | filled (primary, danger) buttons, a checked choice card |
| `--kl-sh-ink-sm` | `3px 4px 0 stroke` | small filled buttons, active nav item |

## Type

| Token | Value |
|---|---|
| `--kl-font-display` | Nunito (italic 800/900), then Avenir Next |
| `--kl-font-sans` | Inter / Inter Variable, then system |
| `--kl-font-mono` | JetBrains Mono, Cascadia Code, Consolas |
| `--kl-text-xs … 4xl` | 12, 13, 15, 17, 21, 28, 40, 56px |

Body is Inter 500 at 15px/1.45. Labels and titles are 800. Buttons, brand and modal titles are display italic 800/900.

## Space, motion, layout, layers

- `--kl-space-1 … 16`: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px
- `--kl-dur-fast` 120ms, `--kl-dur` 200ms, `--kl-ease-pop` (overshooting cubic-bezier, only for things that appear on their own: popover, tooltip, modal, toast, and CSS fallbacks)
- `--kl-container-max` 1080px, `--kl-side-w` 248px, `--kl-nav-h` 64px
- z-index: `--kl-z-nav` 40, `--kl-z-pop` 50, `--kl-z-tooltip` 60, `--kl-z-modal` 80, `--kl-z-toast` 90

## Re-theming

Override tokens in a later stylesheet on `:root` (light), and on `:root[data-theme="dark"]` plus the `prefers-color-scheme: dark` block (dark). Keep the pairs: if `--kl-pri` changes, check `--kl-on-pri` still reaches 4.5:1. Keep `--kl-stroke` dark in both modes.
