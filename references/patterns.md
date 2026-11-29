# Designing screens with NS Design

The components make a screen look like NS Design. This file is about making it look *designed*: what goes where, what is loud, what stays quiet, and which ready-made layouts to start from. Read it before building any new screen.

## 1. Before you draw (answer these first)

1. **Who is here and what did they come to do?** One sentence. That task is the screen's job.
2. **What is the one action?** It becomes the only primary (violet) button in view.
3. **What is the one thing that matters most?** It becomes the loud card (`.kl-card.is-loud`) or the loud stat. Everything else is quiet.
4. **Which states exist?** Empty, loading, error, one item, many items, no permission. Design each; do not leave them to chance (section 6).
5. **Where does it run?** Tauri desktop (dense, sidebar, Ctrl+K), web page (navbar, wider rhythm), phone (tab bar, one column, 375px).

If you cannot answer 2 and 3, the screen is doing too much: split it or ask the user.

## 2. The hierarchy budget (per view)

| Element | Budget | Notes |
|---|---|---|
| `.kl-display` | 1 per page, web pages only | Apps use `.kl-title` for the screen title. Wrap one word in `<em>` for the violet line. |
| Loud card / loud stat | 1 | The answer to question 3. A second loud thing makes both quiet. |
| Primary button | 1 in view | On a long scrolling page, one per screenful (hero, pricing, closing call to action). |
| Pink | 2 to 3 small spots | Eyebrow, a count badge, a sticker. Never a fill larger than a badge. |
| Violet fills | State only | "On", "selected", "current", the primary action. Not decoration. |
| Tilted shapes | 2 per viewport | Icon tiles and stickers only, between -6° and 6°. Never text blocks or controls. |

## 3. Rhythm and size

- **Section to section:** `kl-stack is-loose` (32px), or `.kl-section + .kl-section` (48px). Landing pages can go to 64px (`--kl-space-16`).
- **Inside a card:** 20px padding, `kl-stack` (16px) between groups, `is-tight` (8px) between a label and its control or a title and its subtitle.
- **Header block:** eyebrow + title + lead in one `kl-stack is-tight`. Breadcrumbs go inside that same stack, above the title.
- **Reading widths:** text 62ch (`.kl-lead` already caps it), forms 480 to 560px, settings pages 720px, everything else the 1080px container.
- **Density by platform:** desktop apps use `is-sm` buttons and tabs in headers and toolbars, 36px rows; landing heroes use `is-lg` buttons. Inside one card, keep one size.
- **Grids:** `kl-grid` (auto-fit, 280px) for cards of equal weight; `cols-2` / `cols-3` when the count is known; an asymmetric main + side split (`1.7fr / 1fr`) for dashboards. Collapse to one column under 720 to 1180px depending on what the side column holds.

## 4. Layout recipes

Ready pages in `assets/demo/` show each recipe working, in light and dark, down to 375px. Start from the closest one and change the content, not the structure.

### Desktop app home / dashboard (`dashboard.html`)
```
.kl-shell
  aside.kl-shell-side > nav.kl-side (brand, sections, items with count badges, user row at the bottom)
  main.kl-shell-main > .kl-stack.is-loose
    header: crumbs, .kl-title with <em>name</em>, one-line status · right: [Ara Ctrl K] [primary: Yeni …]
    .kl-stats (3 to 4 tiles, at most one loud)
    two columns: main card (segmented filter, search, table, pager) | side (loud "next step" card with Steps, Timeline)
  nav.kl-tabbar (phones) · dialog.kl-cmd · dialog.kl-drawer (row details) · dialog.kl-modal (create)
```

### List to detail
Table rows are clickable (`tabindex="0"`, Enter opens). The detail opens in a **Drawer**, not a new page, so the list keeps its scroll and filters. Destructive actions sit in the drawer's overflow `Menu`, confirmed in a `Modal`.

### Settings
One `Card` per topic with an `h2`, holding a `ListGroup` of `Setting` rows. Switches apply at once and confirm with a toast; text fields save with a sticky footer (`CardFoot` with ghost "Vazgeç" + primary "Kaydet"). Put rarely used options in a `Disclosure solo` titled "Gelişmiş". Choices with a sentence each (plan, theme) use `ChoiceCard` or `ListOption`.

### Create / edit
- Up to 4 fields: `Modal`.
- 5 to 12 fields, or editing an existing thing: `Drawer` with a footer.
- More, or in clear groups: a full page wizard with `Steps` on top, one card per step, Back (ghost) and Next (primary) at the bottom right.

### Onboarding and first run
An `EmptyState` with one primary action is the first screen of any list. On the home screen, a loud card with vertical `Steps` ("2 adım kaldı") guides setup and goes away when done.

### Landing page (`landing.html`)
```
nav.kl-nav (brand with <em>, 3 links, theme, ghost/plain sign-in)
hero: 2 columns → left: eyebrow, display with <em>, lead, [primary lg + ghost lg], social proof (avatars + one number)
                → right: a product shot built from real components in a loud card, tilted 1.5°, pink sticker badge
features: centred eyebrow + title, kl-grid cols-3 of quiet cards, each with a tilted icon tile
how it works: Steps in a card
pricing: segmented monthly/yearly, cols-3, the recommended plan is the loud card with the sticker and the primary button
faq: Accordion single, max 720px, centred
closing CTA: loud card in pri-wash, title with <em>, email + primary
footer: hairline top, dim small text
```

### Sign in
Centred `Card is-loud` at most 400px wide, `.kl-title` (not display), fields, one primary block button, a ghost text link below. Nothing else on the page except the brand.

## 5. The drawn character (what makes it NS Design, not just "a UI")

- **Sticker logic:** flat fill, ink outline, solid offset shadow. Things that matter sit higher (bigger shadow); pressed things sink into their shadow.
- **One violet word:** titles get an `<em>` on the word that carries the meaning ("Günaydın, *Enes*", "Az ayar, *çok iş*").
- **Dashed means "not yet":** step connectors to come, the dropzone, an empty slot. Solid means done or real.
- **Small tilts** on decorative tiles and stickers (section 2 budget) make it feel hand placed. Controls and text never tilt.
- **Italic heavy numbers:** stats, prices and progress values use the display face; body numbers stay Inter with tabular figures.
- **Motion is a reaction,** never an idle loop: press squashes, change pops, arrival overshoots, leaving shrinks.

## 6. States checklist

| State | Use |
|---|---|
| Loading under ~1 s, or inside a button | `Spinner` |
| Loading a layout | `Skeleton` blocks shaped like the real content |
| Empty | `EmptyState` with icon, one-line reason, one primary action |
| No results (search/filter) | `EmptyState` with a search icon and "Aramayı ya da filtreyi değiştir." (no primary) |
| Error on the page | `Alert tone="bad"` with a retry action |
| Error on a field | `aria-invalid` + `.kl-error` text that says how to fix it |
| Success | `toast(..., { tone: "ok" })`, never a modal |
| Long text | `.kl-truncate` (ellipsis) in rows and table cells, wrap in cards |
| Many items | search + `Pagination` (or a segmented filter first) |
| Not allowed | disabled control + `Tooltip` saying why |

## 7. Copy

- The user's language (Turkish when they write Turkish), sentence case, short.
- Buttons are verbs that say what happens: "Kaydet", "Projeyi sil", "Davet et". Never "Tamam" or "Evet" alone.
- Confirmations name the thing and the consequence: "zihin silinsin mi? Bu işlem geri alınamaz."
- Numbers and dates in the user's locale: `2.481`, `₺84,2`, `5 dk önce`.
- Exclamation marks only in a success toast, at most one.

## 8. Do and don't

| Don't | Do |
|---|---|
| Every card loud | One loud card. Give the other cards a hairline border and a small solid offset. |
| Two violet buttons side by side | Primary + plain or ghost |
| Pink section backgrounds | `--kl-pri-wash` for a tinted section |
| A new colour for a category | Badge tones (`ok`, `warn`, `bad`, `pri`, `acc`, `quiet`) |
| Icons without labels in main navigation | Icon + text; icon-only only in toolbars, with `aria-label` |
| A table inside `Card flush` with a `Select` in it | Keep popovers out of clipped containers |
| A modal for a long form | A drawer |
| Fading things out | Shrinking them away (`shrinkAway`) |
| Centred body text | Centre only short headings and CTAs |

## 9. Critique pass (do it before saying done)

1. **Squint test:** blur your eyes on a screenshot. The first thing you see must be the answer to question 3, the second the primary action.
2. **Count the budget** in section 2.
3. **Check every state** in section 6 that the screen can reach.
4. **Light, dark, 375px.** Screenshot all three. In dark mode, outlines must still be near-black.
5. **Hands on:** press a button, flip a switch, open the palette with Ctrl+K, open and close a drawer with the keyboard.
6. Run the checker. Then say what you checked and what you did not.
