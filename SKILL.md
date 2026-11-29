---
name: ns-design-skill
description: NS-design-skill (the NS Design system), a playful ink-and-paper design system inspired by anime key animation, for Tauri + React apps and plain HTML pages. Use only when the user names NS-design-skill / NS Design, or asks for this specific look (thick ink outlines, solid offset shadows with no blur, lavender and violet with pink accents, italic heavy display type, squash-and-overshoot spring motion), or for a fun, characterful, cartoon-like or "anime" UI. Otherwise the default house system (amber-ui) applies. Provides tokens (light and dark), 45+ kl-* components (forms, navigation, data, overlays, command palette, drawer, stats, steps, timeline, dropzone), a framework-free spring motion core, a React component kit, screen-design guidance with dashboard and landing page templates, a project installer and a rule checker.
---

# NS-design-skill

Paper, ink and a violet line. An NS Design control is plain at rest and reacts like a drawn cut when used: it squashes when pressed (keeping its volume) and overshoots on a spring when released. There are no drawn effects, no particles and no lettering. The look comes from flat tones, thick outlines and solid offset shadows.

The design is already decided. Your job is to **compose** it, not to restyle it. If something seems to need a new colour, radius or look, use the closest token or component and tell the user what you chose.

Composing well is the skill: for any new screen, do section 3 (design the screen) before writing markup, and start from the closest template in `assets/demo/`.

## 1. Add it to a project

The kit has three layers. The first three files work everywhere; React is a thin layer on top.

| File | What it is | Used by |
|---|---|---|
| `tokens.css` | colours (light + dark), fonts, type, space, radius, shadow | everything |
| `ui.css` | `kl-*` component classes (the contract) | everything |
| `spring.js` (+ `spring.d.ts`) | springs, `squash`, `springVar`, `bind()`, `toast()` | everything |
| `components.tsx`, `index.ts`, `env.d.ts` | React components and hooks | React only |

**Tauri + React (main target).** Create the app with the official template, then install:

```bash
npm create tauri-app@latest <name> -- --template react-ts
node <skill-dir>/scripts/add-to-project.mjs <name>
cd <name> && npm i @fontsource-variable/inter @fontsource/nunito
```

In `src/main.tsx`, delete the template's CSS imports and put at the top:

```ts
import "@fontsource-variable/inter";
import "@fontsource/nunito/800-italic.css";
import "@fontsource/nunito/900-italic.css";
import "./ui";
```

Wrap the app in `<ToastProvider>` and give `<body>` the class `kl-page` in `index.html`. Fonts are bundled by Vite, so the Tauri window works offline. Do not use a font CDN in Tauri.

**Vite + React (web):** the same `add-to-project.mjs` command on an existing project.

**Plain HTML (no framework):** `node <skill-dir>/scripts/add-to-project.mjs <dir> --plain` copies `tokens.css`, `ui.css`, `spring.js` to `<dir>/ns-design/` and prints the `<head>` lines (Google Fonts link + the two stylesheets) and the one module script (`import { bind } from "./ns-design/spring.js"; bind();`). Add `--template=dashboard` (desktop app shell) or `--template=landing` (landing page) to also write that page, already wired to `ns-design/`, as a starting screen. Write the rest of the markup from `references/components.md`. Pages must be served over http, not opened as `file://`.

Re-running the installer updates the copied files. Changes to the system go into the skill's `assets/ui/`, never into one project's copy.

## 2. Hard rules

1. **Tokens only.** No hex/rgb/hsl, no `font-family`, no gradients, no blurred shadows in app code. Use `var(--kl-*)`. The list is in `references/tokens.md`.
2. **Two tones and a line.** Every surface is a flat fill plus an outline: `--kl-bw` (3px) on controls and loud cards, `--kl-bw-mid` (2.5px) on small parts, `--kl-bw-thin` (1.5px `--kl-hair`) on quiet cards and dividers. Outlines use `--kl-stroke`, text uses `--kl-ink`; never swap them. In dark mode the text turns light but the stroke stays near-black, which is what keeps the sticker look.
3. **Shadows are solid offsets**: `--kl-sh` (6/7px in `--kl-shadow`, lavender or night violet), `--kl-sh-sm` (3/4px), `--kl-sh-ink` / `--kl-sh-ink-sm` (stroke colour, for filled primary/danger buttons and active nav). Use the small solid offset on standard cards and the larger offset on the loud card. Never blur.
4. **Surfaces, back to front:** `--kl-paper` (page) → `--kl-card` (cards, popovers, modal) → `--kl-control` (buttons, inputs, boxes, lists, tab bars). Hover is `--kl-hover`; a selected surface is `--kl-pri-wash`.
5. **Pink is for accents only**: focus ring, radio dot, progress fill, caret, error text (`--kl-acc-text`), the eyebrow, a count badge. Never a large background.
6. **Violet is the "on" colour**: primary button, switch on, checked box, selected tab/option/chip, active nav item (`--kl-pri`, text on it `--kl-on-pri`). One primary button per view.
7. **Never a native dropdown list.** `<select>` option lists cannot be themed. React: `<Select>`. Plain HTML: write `select.kl-select` and `bind()` swaps in the themed listbox (the native select stays hidden and keeps the value for forms).
8. **Type**: display (`.kl-display`, `.kl-title`, `.kl-h2`, buttons, modal titles) is Nunito *italic 800*; everything else is Inter 500 to 800. Nothing else. Sentence case.
9. **Motion is springs, not easings**, for anything the hand moves. Use `useSquash` / `useSpringVar` / `pop` (React) or `bind()` / `squash` / `springVar` (plain). No framer-motion, react-spring or GSAP. Things leave by **shrinking, not fading**. Nothing moves at rest (a spinner is the only loop, and it turns on 8 drawn frames).
10. **Both modes always.** Light is the default; dark comes from the OS or `data-theme="dark"` on `<html>`. Use `useTheme()` in React. Check every screen in both.
11. **Run `npm run check:ui`** (added by the installer) and fix every error before saying UI work is done.

## 3. Design the screen first

Full method, recipes and the do/don't list: `references/patterns.md`. Read it before any new screen. In short:

1. **Answer five questions:** who is here and what for; the **one action** (the only primary button in view); the **one thing that matters** (the only loud card or loud stat); which states exist (empty, loading, error, many, not allowed); where it runs (Tauri desktop, web, phone).
2. **Start from a template**, not a blank file: `assets/demo/dashboard.html` (desktop app shell: sidebar, stats, table with search and filter, row details in a drawer, Ctrl+K palette, create modal, tab bar on phones) or `assets/demo/landing.html` (hero with product shot, features, steps, pricing, FAQ, closing call to action). For single components, `gallery.html`.
3. **Keep the budget per view:** one `.kl-display` (web pages only; apps use `.kl-title`), one loud card, one primary button, pink in two or three small spots, at most two tilted decorative shapes.
4. **Pick the container by size:** up to 4 fields in a `Modal`, a longer form or row details in a `Drawer`, grouped steps on a page with `Steps`. Lists start with an `EmptyState`; desktop apps with several screens get a `CommandPalette`.
5. **Critique before done:** squint test (the loud thing is seen first, the primary action second), every reachable state, light, dark and 375px.

## 4. Choosing components

| Need | React | Plain HTML class |
|---|---|---|
| Main action (one per view) | `<Button variant="primary">` | `.kl-btn.is-primary` |
| Other actions | `<Button>`, `variant="ghost"` for low emphasis | `.kl-btn`, `.kl-btn.is-ghost` |
| Destructive | `<Button variant="danger">` (in a `Modal` to confirm) | `.kl-btn.is-danger` |
| Icon-only | `<Button icon aria-label="…">` | `.kl-btn.is-icon` + `aria-label` |
| Overflow actions (edit, copy, delete) | `<Menu trigger={…} items>` | `.kl-menu-wrap` > `button[aria-haspopup=menu]` + `.kl-pop.kl-menu` |
| Group of content | `<Card>`, `<CardHead>`, `<CardFoot>` | `.kl-card`, `.kl-card-head`, `.kl-card-foot` |
| The one thing that matters on a screen | `<Card loud>` | `.kl-card.is-loud` |
| Text input with label / hint / error | `<Field>` + `<Input>` / `<Textarea>` | `.kl-field` > `.kl-label` + `.kl-input` + `.kl-hint` / `.kl-error` |
| Search | `<SearchField>` | `label.kl-search` |
| One of many (6+), or a compact pick | `<Select options>` (themed listbox) | `select.kl-select` (themed by `bind()`) |
| One of 2 to 5 | `<RadioGroup>` | `fieldset.kl-radio-group` > `label.kl-radio` |
| Important choice that needs a sentence (plan, payment) | `<ChoiceGroup>` + `<ChoiceCard>` | `.kl-choices` > `label.kl-choice` |
| Filters, tags (multi) | `<Chip>` in `.kl-chips` | `label.kl-chip` |
| Choice in a settings list | `<ListGroup radio>` + `<ListOption>` | `.kl-list` > `label.kl-list-option` |
| Setting row (label + any control) | `<Setting>` inside `<ListGroup>` or a `Card` | `.kl-setting` |
| Setting that applies at once | `<Switch>` (in a `Setting`, or `between`) | `label.kl-switch` |
| Yes/no in a form | `<Checkbox>` | `label.kl-check` |
| Number in a range | `<Slider>` | `input.kl-slider` |
| Switch views | `<Tabs>` | `.kl-tabs` > `button.kl-tab[aria-selected]` |
| Mode of one view (list / grid) | `<SegmentedControl>` | `.kl-tabs[data-kl-segmented]` > `button.kl-tab[aria-checked]` |
| Known progress | `<Progress>` | `.kl-progress[data-value]`, `setProgress()` |
| Short wait / layout placeholder | `<Spinner>` / `<Skeleton>` | `.kl-spinner` / `.kl-skeleton` |
| Status label | `<Badge tone>` | `.kl-badge.is-*` |
| Message on the page | `<Alert tone title>` | `.kl-alert.is-*` (+ `[data-kl-dismiss]`) |
| Transient confirmation | `useToast().show(msg, { tone })` | `toast(msg, { tone })` |
| Confirm before acting | `<Modal>` | `dialog.kl-modal` + `[data-kl-open]` / `[data-kl-close]` |
| Tabular data | `<Table columns rows rowKey>` | `.kl-table-wrap` > `table.kl-table` |
| Hint on hover/focus | `<Tooltip>` | `.kl-tip-wrap` > `.kl-tip` |
| Shortcut | `<Kbd>` | `kbd.kl-kbd` |
| People | `<Avatar>`, `<AvatarGroup max>` | `.kl-avatar`, `.kl-avatars` |
| Nothing yet | `<EmptyState icon>` | `.kl-empty` |
| Web navigation | `<Navbar>` | `nav.kl-nav` |
| Desktop (Tauri) navigation | `<Sidebar>` in `.kl-shell-side` | `nav.kl-side` |
| Mobile bottom navigation | `<TabBar>` | `nav.kl-tabbar` |
| Where am I (nested pages) | `<Breadcrumbs>` | `nav.kl-crumbs` > `ol` |
| Many pages of results | `<Pagination>` | `nav.kl-pager` > `button.kl-page-btn` |
| Jump anywhere, run any action (Ctrl+K) | `<CommandPalette>` | `dialog.kl-cmd[data-kl-hotkey=k]` |
| Row details, a longer edit form | `<Drawer>` | `dialog.kl-drawer` + `[data-kl-open]` |
| Multi-step setup or wizard | `<Steps current>` | `ol.kl-steps` (`is-vertical`), `setStep()` |
| FAQ, "advanced" options | `<Accordion single>`, `<Disclosure solo>` | `.kl-accordion` > `details.kl-disclosure` |
| Exact small number (seats, copies) | `<NumberField>` | `.kl-number` > `[data-kl-dec]` + `input` + `[data-kl-inc]` |
| Free-text labels | `<TagInput>`, `<Tag onRemove>` | `.kl-tag-input`, `.kl-tag` |
| Upload | `<Dropzone>` | `label.kl-drop` > `input[type=file]` |
| Key numbers on a dashboard | `<Stat>` in `.kl-stats` | `.kl-stats` > `.kl-stat` |
| Activity, history | `<Timeline>` | `ol.kl-timeline` > `li.kl-tl-item` |
| Command or code to copy | `<CodeBlock>` | `.kl-codeblock` + `[data-kl-copy]` |

Exact markup, props and examples: `references/components.md`.

## 5. Layout

- Web page: `body.kl-page` > `Navbar` + `.kl-container` (max 1080px, 16px gutters) > sections; on phones add a `TabBar`.
- Desktop (Tauri) app: `body.kl-page` > `.kl-shell` > `aside.kl-shell-side` (`Sidebar`) + `main.kl-shell-main`. Under 760px the sidebar hides; show a `TabBar` there.
- Arrange with `.kl-stack` (`is-tight`, `is-loose`), `.kl-row` (`is-between`, `is-end`, `is-center`, `is-tight`, `is-nowrap`), `.kl-grid` (auto-fit, min 280px) or `.kl-grid.cols-2|3` (single column under 720px), `.kl-grow`. Inputs and selects fill their container; in a row wrap them in `.kl-w-sm` (200), `.kl-w-md` (280), `.kl-w-lg` (400) or `.kl-grow`.
- Long single-line text in rows and cells: `.kl-truncate`.
- Type roles: `.kl-display` (one per page; wrap a word in `<em>` for violet), `.kl-title`, `.kl-h2`, `.kl-eyebrow` (pink, small caps label), `.kl-lead`, `.kl-muted`, `.kl-small`, `.kl-code`.
- Everything must work at 375px with no sideways scroll.
- Tauri desktop: keep the native title bar unless asked. For a custom one, follow amber-ui's `references/titlebar.md` but style it with `--kl-*` tokens.

## 6. Motion

Details and tuning: `references/motion.md`. In short:

- Buttons squash on press and overshoot on release (`squash`); CSS also sinks them into their shadow (`translate`). JS owns `scale`, CSS owns `translate`, so they never fight.
- Switch knob, tab indicator, radio dot and progress fill are CSS variables driven by `springVar`. A second variable (`--kl-s`, 0 to 1) carries the spring's speed, so fast moves smear and slow ones do not.
- Without JS every control still works and animates with a CSS fallback; `.kl-sprung` (added by `springVar`) turns that fallback off.
- `prefers-reduced-motion`: squash and pop are skipped, springs jump to the end, CSS animations end instantly. State still changes.
- New motion follows the same beats: press (anticipation), the moment of change (hit), overshoot (follow-through), settle. Do not add idle animation.

## 7. Copy and accessibility

- UI text in the user's language (Turkish if they write in Turkish), sentence case.
- Real controls inside: `<button>`, `<input type=checkbox role=switch>`, `<input type=radio>`, `role=tablist/tab`, `<dialog>`. Do not replace them with divs.
- Every icon-only button has `aria-label`; every input has a label. Never remove the pink focus ring.
- `--kl-dim` is the lightest colour allowed for text (4.99:1 on white). `--kl-mute` is for placeholders and decoration only.

## 8. Before you finish

- [ ] Section 3 done: one primary and one loud thing per view, every reachable state designed, squint test passed
- [ ] `npm run check:ui` passes with 0 errors (plain HTML: `node <skill-dir>/scripts/check-ui.mjs <dir>`)
- [ ] Checked in light and dark
- [ ] One primary (violet) button per view at most; pink only on accents
- [ ] No native `<select>` list shows anywhere (React `Select`, or `bind()` in plain HTML)
- [ ] Opened every Select and Menu with the mouse and the keyboard (arrows, Enter, Esc)
- [ ] Works at 375px with no sideways scroll
- [ ] Pressed a button, flipped a switch and changed a tab in a real browser (or the Tauri window) and the springs settle
- [ ] `npm run build` succeeds

Say what you checked and how, and what you did not check.

## Known limits

- A toast shown while a `Modal`, `Drawer` or `CommandPalette` is open sits under its backdrop (dialogs are in the browser's top layer). Show the toast after closing it.
- Opening one dialog from another (palette item that opens a drawer): close the first, then open the second on the next tick (`setTimeout`), as the templates do.
- The slider uses the native range input; the thumb squashes with CSS on `:active`, not with a spring.
- Popovers (Select, Menu) open inside their wrapper with `position: absolute`. A parent with `overflow: hidden` (for example `Card flush`) clips them; keep them out of clipped containers.
- Tested in Chromium (WebView2 on Windows uses it). WebKitGTK (Tauri on Linux) and Safari support everything used, but were not checked.

## Files

- `assets/ui/`: the system, copied into projects (`src/ui/` for React, `ns-design/` for plain HTML)
- `assets/demo/gallery.html`: every component in plain HTML; serve the skill folder over http to view it
- `assets/demo/dashboard.html`: desktop app template (shell, stats, table, drawer, palette, modal, tab bar)
- `assets/demo/landing.html`: landing page template (hero, features, steps, pricing, FAQ, CTA)
- `assets/demo/App.tsx`: every component in React (a good starting screen)
- `scripts/add-to-project.mjs`: installer; `scripts/check-ui.mjs`: rule checker
- `references/patterns.md`: screen design method, layout recipes, states, copy, do/don't, critique pass
- `references/tokens.md`, `references/components.md`, `references/motion.md`
