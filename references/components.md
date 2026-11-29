# NS Design components

Each entry: the React API, then the plain HTML markup (which is also what React renders). In plain HTML, call `bind()` from `spring.js` once after the markup exists (again after adding markup; bound elements are skipped).

## Button

```tsx
<Button variant="primary" onClick={save}>Kaydet</Button>
<Button>Vazgeç</Button>
<Button variant="ghost" size="sm">Atla</Button>
<Button variant="danger">Sil</Button>
<Button icon aria-label="Ekle"><PlusIcon /></Button>
```
Props: `variant` `"default" | "primary" | "ghost" | "danger"`, `size` `"sm" | "md" | "lg"`, `icon`, `block`, and every `<button>` attribute. `type` defaults to `"button"`.

```html
<button class="kl-btn is-primary" type="button">Kaydet</button>
<button class="kl-btn is-sm is-ghost" type="button">Atla</button>
<button class="kl-btn is-icon" type="button" aria-label="Ekle"><svg …/></button>
```
Add `data-kl-static` to opt a button out of the squash. Icons: any outline SVG at 18px with `stroke="currentColor"` and stroke width 2.5 to 3 (lucide-react with `strokeWidth={2.75}` fits).

## Card

```tsx
<Card>
  <CardHead title="Ayarlar" aside={<Badge tone="quiet">3</Badge>} />
  …
  <CardFoot><Button size="sm">Kaydet</Button></CardFoot>
</Card>
```
```html
<article class="kl-card">
  <div class="kl-card-head"><h3 class="kl-card-title">Ayarlar</h3></div>
  …
  <div class="kl-card-foot">…</div>
</article>
```
All cards share the same 3 px ink outline and 6 × 7 px solid offset. `loud` / `.is-loud` remains available as a compatibility marker. `flush` / `.is-flush` removes padding for lists and tables.

## Field, Input, Textarea

```tsx
<Field label="Proje adı" htmlFor="pn" hint="Sonra değiştirebilirsin." error={err}>
  <Input id="pn" value={v} onChange={(e) => setV(e.target.value)} invalid={!!err} />
</Field>
```
When `error` is set it replaces the hint and gets `role="alert"`.

```html
<div class="kl-field">
  <label class="kl-label" for="pn">Proje adı</label>
  <input class="kl-input" id="pn" aria-invalid="true" aria-describedby="pn-err">
  <p class="kl-error" id="pn-err">En az 3 harf.</p>
</div>
```

## Select (themed listbox)

The native `<select>` option list cannot be styled, so NS Design draws its own: a trigger in the input style and a popover list where the selected option is a violet sticker with a tick. Keys: arrows (disabled options are skipped), Home/End, Enter/Space, Esc, Tab, and type-ahead. It flips up when there is no room below.

```tsx
<Field label="Çerçeve" htmlFor="fw">
  <Select id="fw" value={fw} onChange={setFw} placeholder="Seç…" options={[
    { value: "tauri", label: "Tauri + React", description: "Masaüstü, küçük paket" },
    { value: "vite", label: "Vite + React" },
    { value: "electron", label: "Electron", disabled: true },
  ]} />
</Field>
```
Props: `options` (`value`, `label`, `description?`, `icon?`, `disabled?`), `value` (`""` shows the placeholder), `onChange`, `placeholder`, `id`, `name` (adds a hidden input for forms), `disabled`, `invalid`, `aria-label` (when there is no visible label).

Plain HTML: write a normal select and `bind()` themes it. The native select stays (hidden) and keeps the value, so `select.value`, `change` listeners and form submit all work. Its `id` moves to the trigger so `<label for>` still points at the visible control; the native one becomes `<id>-native`.
```html
<label class="kl-label" for="fw">Çerçeve</label>
<select class="kl-select" id="fw"><option>Tauri + React</option><option>Vite + React</option><option disabled>Electron</option></select>
```

## SearchField

```tsx
<SearchField value={q} onChange={setQ} placeholder="Projelerde ara" />
```
```html
<label class="kl-search">
  <svg class="kl-ico">…search icon…</svg>
  <input class="kl-input" type="search" placeholder="Projelerde ara" aria-label="Projelerde ara">
  <button class="kl-search-clear" type="button" aria-label="Aramayı temizle" hidden><svg class="kl-ico">…x…</svg></button>
</label>
```
`bind()` shows the clear button when there is text.

## Menu

```tsx
<Menu align="end" trigger={<Button variant="ghost" size="sm" icon aria-label="Diğer işlemler"><MoreHorizontal /></Button>} items={[
  { section: "Proje" },
  { label: "Düzenle", icon: <Pencil />, onSelect: edit },
  { label: "Kopyala", icon: <Copy />, shortcut: "Ctrl D", onSelect: copy },
  { separator: true },
  { label: "Sil", icon: <Trash2 />, danger: true, onSelect: () => setConfirm(true) },
]} />
```
The trigger must be a `Button` (it receives the ref and aria wiring). Opening focuses the first item; arrows move (wrapping), Home/End, Esc closes and returns focus; choosing closes and returns focus. `align="end"` anchors it to the right edge (use it near the right side of the screen).
```html
<div class="kl-menu-wrap">
  <button class="kl-btn is-ghost is-icon is-sm" type="button" aria-haspopup="menu" aria-label="Diğer işlemler">…</button>
  <div class="kl-pop kl-menu is-end">
    <div class="kl-menu-label">Proje</div>
    <button class="kl-menu-item" type="button"><svg class="kl-ico">…</svg>Düzenle<kbd>Ctrl E</kbd></button>
    <hr class="kl-menu-sep">
    <button class="kl-menu-item is-danger" type="button">Sil</button>
  </div>
</div>
```

## Checkbox

```tsx
<Checkbox checked={ok} onChange={setOk}>Şartları kabul ediyorum</Checkbox>
```
```html
<label class="kl-check"><input type="checkbox"><span class="kl-check-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg></span>Şartları kabul ediyorum</label>
```

## Switch

```tsx
<Switch between checked={on} onChange={setOn}>Bildirimler</Switch>
```
`between` puts the label on the left and the switch on the right (settings rows).
```html
<label class="kl-switch is-between">Bildirimler
  <input type="checkbox" role="switch" checked><span class="kl-switch-track"><span class="kl-switch-knob"></span></span>
</label>
```
Without `is-between`, put the text after the track.

## RadioGroup

```tsx
<RadioGroup legend="Plan" value={plan} onChange={setPlan}
  options={[{ value: "free", label: "Ücretsiz" }, { value: "pro", label: "Pro" }]} />
```
```html
<fieldset class="kl-radio-group">
  <legend>Plan</legend>
  <label class="kl-radio"><input type="radio" name="plan" value="free" checked><span class="kl-radio-dot"></span>Ücretsiz</label>
  <label class="kl-radio"><input type="radio" name="plan" value="pro"><span class="kl-radio-dot"></span>Pro</label>
</fieldset>
```

## Chip

Multi-select pill for filters and tags. Checked = violet with a tick that grows in.
```tsx
<div className="kl-chips" role="group" aria-label="Etiketler">
  <Chip checked={f.design} onChange={(c) => setF({ ...f, design: c })}>Tasarım</Chip>
</div>
```
```html
<div class="kl-chips" role="group" aria-label="Etiketler">
  <label class="kl-chip"><input type="checkbox"><span class="kl-chip-body"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>Tasarım</span></label>
</div>
```

## ChoiceCard

A selectable tile for an important choice that needs a sentence (plan, payment method, template). Checked = violet wash, ink shadow, filled icon and a tick in the corner.
```tsx
<ChoiceGroup aria-label="Plan seç">
  <ChoiceCard name="plan" checked={plan === "pro"} onChange={() => setPlan("pro")} icon={<Rocket />} title="Pro" description="Senkron ve yedek · ₺99/ay" />
</ChoiceGroup>
<ChoiceCard type="checkbox" checked={mail} onChange={setMail} title="E-posta bildirimleri" description="Haftalık özet" />
```
```html
<div class="kl-choices" role="radiogroup" aria-label="Plan seç">
  <label class="kl-choice"><input type="radio" name="plan"><span class="kl-choice-body">
    <span class="kl-choice-icon"><svg class="kl-ico">…</svg></span>
    <span><span class="kl-choice-title">Pro</span><span class="kl-choice-desc">Senkron ve yedek · ₺99/ay</span></span>
    <span class="kl-choice-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
  </span></label>
</div>
```

## ListGroup, ListOption, Setting

A settings-style list in one outlined block. `ListOption` is a choice with a tick on the right; `Setting` is a label with any control on the right.
```tsx
<ListGroup radio aria-label="Tema">
  <ListOption name="theme" checked={t === "system"} onChange={() => setT("system")} label="Sistem" description="Cihazı izler" />
  <ListOption name="theme" checked={t === "dark"} onChange={() => setT("dark")} label="Koyu" />
</ListGroup>
<ListGroup>
  <Setting label="Başlangıçta aç" description="Bilgisayar açılınca başlat"><Switch aria-label="Başlangıçta aç" checked={on} onChange={setOn} /></Setting>
  <Setting label="Dil"><div className="kl-w-sm"><Select aria-label="Dil" value={lang} onChange={setLang} options={langs} /></div></Setting>
</ListGroup>
```
```html
<div class="kl-list" role="radiogroup" aria-label="Tema">
  <label class="kl-list-option"><input type="radio" name="theme" checked><span class="kl-list-text">Sistem<small>Cihazı izler</small></span><svg class="kl-list-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></label>
</div>
<div class="kl-list">
  <div class="kl-setting"><span class="kl-setting-text">Başlangıçta aç<small>…</small></span><label class="kl-switch">…</label></div>
</div>
```
`.kl-setting` rows directly inside a `.kl-card` also work, separated by hairlines.

## Slider

```tsx
<Field label={`Ses ${vol}`} htmlFor="vol"><Slider id="vol" value={vol} onChange={setVol} min={0} max={100} /></Field>
```
```html
<input class="kl-slider" type="range" min="0" max="100" value="40">
```
The filled part follows `--kl-p` (0..1), set by the React component or by `bind()`.

## Tabs

```tsx
<Tabs aria-label="Görünüm" value={view} onChange={setView}
  items={[{ value: "genel", label: "Genel", panelId: "p-genel" }, { value: "tema", label: "Tema" }]} />
{view === "genel" && <div id="p-genel" role="tabpanel">…</div>}
```
Arrow keys, Home and End move between tabs. `block` stretches the tabs to full width.
```html
<div class="kl-tabs" aria-label="Görünüm">
  <button class="kl-tab" type="button" aria-selected="true" aria-controls="p1">Genel</button>
  <button class="kl-tab" type="button" aria-selected="false" aria-controls="p2">Tema</button>
</div>
<div id="p1" role="tabpanel">…</div><div id="p2" role="tabpanel" hidden>…</div>
```
`bind()` adds the sliding indicator, roles, keyboard and panel `hidden`; listen for the `kl-change` event (`detail.index`). `size="sm"` / `.is-sm` is the compact version.

## SegmentedControl

Same look as Tabs, but for picking a mode of one view (list / grid) rather than switching panels: `role="radiogroup"` with radio items.
```tsx
<SegmentedControl size="sm" aria-label="Görünüm" value={layout} onChange={setLayout}
  items={[{ value: "list", label: "Liste" }, { value: "grid", label: "Izgara" }]} />
```
```html
<div class="kl-tabs is-sm" data-kl-segmented aria-label="Görünüm">
  <button class="kl-tab" type="button" aria-checked="true">Liste</button>
  <button class="kl-tab" type="button" aria-checked="false">Izgara</button>
</div>
```

## Progress

```tsx
<Progress label="Yükleniyor" value={0.4} />          {/* 0..1, pink */}
<Progress value={0.4} tone="pri" showValue={false} />
```
```html
<div class="kl-progress-head"><span>Yükleniyor</span><span>40%</span></div>
<div class="kl-progress" data-value=".4" role="progressbar" aria-label="Yükleniyor" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40"><i></i></div>
```
Update with `setProgress(el, 0.7)`.

## Badge

```tsx
<Badge>Taslak</Badge> <Badge tone="pri">Yeni</Badge> <Badge tone="ok">Hazır</Badge>
```
Tones: `default`, `quiet`, `pri`, `acc`, `ok`, `bad`, `warn`. HTML: `<span class="kl-badge is-ok">Hazır</span>`.

## Toast

```tsx
// once, around the app: <ToastProvider>…</ToastProvider>
const toast = useToast();
toast.show("Kaydedildi", { tone: "ok" });   // tone: info | ok | bad | warn; timeout ms (0 = stays)
```
```js
import { toast } from "./ns-design/spring.js";
toast("Kaydedildi", { tone: "ok" });        // returns a dismiss function
```
Toasts slide in squashed, settle, and leave by shrinking.

## Modal

```tsx
<Modal open={open} onClose={() => setOpen(false)} title="Proje silinsin mi?"
  actions={<><Button size="sm" onClick={close}>Vazgeç</Button><Button size="sm" variant="danger" onClick={del}>Sil</Button></>}>
  <p className="kl-muted">Bu işlem geri alınamaz.</p>
</Modal>
```
Uses native `<dialog>`: focus trap, Esc and backdrop click close it.
```html
<button class="kl-btn is-danger" type="button" data-kl-open="confirm">Sil…</button>
<dialog class="kl-modal" id="confirm" aria-labelledby="confirm-t">
  <h2 class="kl-modal-title" id="confirm-t">Proje silinsin mi?</h2>
  <p class="kl-muted">Bu işlem geri alınamaz.</p>
  <div class="kl-modal-actions"><button class="kl-btn is-sm" type="button" data-kl-close>Vazgeç</button></div>
</dialog>
```

## Tooltip, Kbd, Avatar, EmptyState

```tsx
<Tooltip content="Yeni proje"><Button icon aria-label="Ekle">+</Button></Tooltip>
<Kbd>Ctrl</Kbd> <Kbd>K</Kbd>
<Avatar name="Enes B" size="sm|md|lg" />            {/* or src="…" */}
<AvatarGroup max={3}><Avatar name="A B" /><Avatar name="C D" />…</AvatarGroup>   {/* extra become "+N" */}
<EmptyState icon={<FolderOpen />} title="Henüz proje yok" action={<Button variant="primary">Oluştur</Button>}>İlk projeni oluştur.</EmptyState>
```
```html
<span class="kl-tip-wrap"><button class="kl-btn is-icon" aria-describedby="t1" aria-label="Ekle">+</button><span class="kl-tip" role="tooltip" id="t1">Yeni proje</span></span>
<kbd class="kl-kbd">K</kbd>
<span class="kl-avatar">EB</span>
<div class="kl-empty"><p class="kl-empty-title">Henüz proje yok</p><p class="kl-muted">…</p></div>
```
Tooltips are for hints only; never put the only copy of important information in one.

## Spinner, Skeleton

```tsx
<Spinner />            {/* size="lg"; label defaults to "Yükleniyor" */}
<Skeleton width="60%" />  <Skeleton round width={40} height={40} />
```
```html
<span class="kl-spinner" role="status" aria-label="Yükleniyor"></span>
<span class="kl-skeleton" style="width:60%"></span>
```
The spinner turns on 8 frames (`steps(8)`), like drawn animation. Use it for short waits; use Skeleton to hold a layout.

## Alert

An outlined message on the page; the tone shows in the icon and the offset shadow, never as a full background.
```tsx
<Alert tone="bad" title="Bağlantı kurulamadı" action={<Button size="sm">Tekrar dene</Button>} onClose={close}>Sunucuya ulaşılamıyor.</Alert>
```
Tones: `info` (default, violet), `ok`, `bad`, `warn`. `bad` gets `role="alert"`, the rest `role="status"`.
```html
<div class="kl-alert is-bad" role="alert">
  <span class="kl-alert-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></span>
  <div class="kl-alert-body"><p class="kl-alert-title">Bağlantı kurulamadı</p><p class="kl-alert-text">…</p><div class="kl-alert-actions">…</div></div>
  <button class="kl-btn is-ghost is-icon is-sm" type="button" data-kl-dismiss aria-label="Kapat">…</button>
</div>
```

## Table

```tsx
const columns: Column<Project>[] = [
  { key: "name", header: "Proje", render: (r) => r.name },
  { key: "status", header: "Durum", render: (r) => <Badge tone="ok">Yayında</Badge> },
  { key: "owner", header: "Sahip", render: (r) => r.owner, dim: true },
  { key: "size", header: "Boyut", render: (r) => r.size, align: "right" },
];
<Table columns={columns} rows={projects} rowKey={(r) => r.id} caption="Projeler" />
```
```html
<div class="kl-table-wrap"><table class="kl-table">
  <thead><tr><th>Proje</th><th class="is-num">Boyut</th></tr></thead>
  <tbody><tr><td>zihin</td><td class="is-num">12,4 MB</td></tr></tbody>
</table></div>
```
The wrapper scrolls sideways on narrow screens.

## Navbar (web)

```tsx
<Navbar brand={<>NS <em>Design</em></>} active={page} onNavigate={setPage}
  links={[{ value: "home", label: "Ana sayfa" }, { value: "docs", label: "Belgeler" }]}
  actions={<Button size="sm" icon aria-label="Temayı değiştir" onClick={toggle}><Moon /></Button>} />
```
```html
<nav class="kl-nav" aria-label="Ana menü">
  <a class="kl-nav-brand" href="/">NS <em>Design</em></a>
  <div class="kl-nav-links"><a class="kl-nav-link" href="/" aria-current="page">Ana sayfa</a></div>
  <div class="kl-nav-actions">…</div>
</nav>
```
Links hide under 640px; put phone navigation in a TabBar.

## Sidebar (desktop / Tauri)

```tsx
<div className="kl-shell">
  <aside className="kl-shell-side">
    <Sidebar brand={<>NS <em>Design</em></>} active={view} onSelect={setView} items={[
      { section: "Çalışma alanı" },
      { value: "inbox", label: "Gelen kutusu", icon: <Inbox />, badge: <Badge tone="acc">12</Badge> },
      { value: "projects", label: "Projeler", icon: <Folder /> },
    ]} />
  </aside>
  <main className="kl-shell-main">…</main>
</div>
```
```html
<nav class="kl-side" aria-label="Gezinme">
  <span class="kl-side-brand">NS <em>Design</em></span>
  <div class="kl-side-section">Çalışma alanı</div>
  <a class="kl-side-item" href="#" aria-current="page"><svg class="kl-ico">…</svg><span>Gelen kutusu</span><span class="kl-badge is-acc">12</span></a>
</nav>
```
The active item is a violet sticker with an ink shadow.

## TabBar (mobile)

```tsx
<TabBar value={tab} onChange={setTab} items={[
  { value: "home", label: "Ana sayfa", icon: <Home /> },
  { value: "me", label: "Profil", icon: <User /> },
]} />
```
Fixed to the bottom and hidden above 760px; `static` shows it in place (for demos). The pill pops when an item becomes active. Leave room at the bottom of the page (`.kl-shell-main` already does under 760px).
```html
<nav class="kl-tabbar" aria-label="Alt menü">
  <a class="kl-tabbar-item" href="/" aria-current="page"><span class="kl-tabbar-pill"><svg class="kl-ico">…</svg></span>Ana sayfa</a>
</nav>
```

## Accordion, Disclosure

```tsx
<Accordion single defaultOpen={["a"]} items={[
  { value: "a", title: "İnternetsiz çalışır mı?", content: "Evet." },
  { value: "b", title: "Dışa aktarma", description: "Markdown, JSON", content: "Tek tıkla." },
]} />
<Disclosure solo title="Gelişmiş ayarlar" defaultOpen={false}>…</Disclosure>
```
`single` keeps one section open. `Disclosure` alone is uncontrolled (`defaultOpen`) or controlled (`open` + `onOpenChange`); `solo` gives it its own outline.
```html
<div class="kl-accordion" data-kl-single>
  <details class="kl-disclosure" open>
    <summary><span class="kl-disclosure-title">Başlık<small>açıklama</small></span>
      <span class="kl-disclosure-chev"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span></summary>
    <div class="kl-disclosure-body">İçerik</div>
  </details>
</div>
```
Native `<details>`, so it works without JS. The chevron turns violet and rotates on a spring; the body drops in. Use it for FAQ and "advanced" settings, never to hide the main content of a screen.

## Breadcrumbs

```tsx
<Breadcrumbs items={[{ label: "Projeler", href: "/p" }, { label: "zihin", onClick: open }, { label: "Ayarlar" }]} />
```
The last item is the current page (`aria-current="page"`, not a link).
```html
<nav class="kl-crumbs" aria-label="Konum"><ol>
  <li><a href="/p">Projeler</a></li><li><span aria-current="page">Ayarlar</span></li>
</ol></nav>
```
Put it directly above the page title, inside the same tight stack. Not needed on a top-level page.

## Pagination

```tsx
<Pagination page={page} count={12} onChange={setPage} info="41–60 / 312" />
```
1-based. Shows first, last, and `siblings` (default 1) around the current page with "…" gaps. Prev/next get `aria-label` (`prevLabel`, `nextLabel`).
```html
<nav class="kl-pager" aria-label="Sayfalar">
  <button class="kl-page-btn" type="button" aria-label="Önceki sayfa"><svg …/></button>
  <button class="kl-page-btn" type="button">1</button>
  <span class="kl-page-gap" aria-hidden="true">…</span>
  <button class="kl-page-btn" type="button" aria-current="page">4</button>
  <span class="kl-pager-info">41–60 / 312</span>
</nav>
```
Page buttons squash like buttons (`bind()` wires `.kl-page-btn`). Place it under the table, in a row with the result count on the left.

## Steps

```tsx
<Steps current={1} steps={[{ label: "Hesap", description: "E-posta" }, { label: "Profil" }, { label: "Bitti" }]} />
<Steps vertical current={2} steps={…} />
```
`current` is 0-based; earlier steps show a tick, the current dot pops when it changes. Dots number themselves (CSS counter).
```html
<ol class="kl-steps" aria-label="Kurulum">
  <li class="kl-step is-done"><span class="kl-step-dot"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span class="kl-step-label">Hesap<small>E-posta</small></span></li>
  <li class="kl-step" aria-current="step">…</li>
  <li class="kl-step">…</li>
</ol>
```
Plain HTML: `setStep(list, index)` from `spring.js` moves it. Horizontal up to 5 steps; more, or in a narrow side column, use `is-vertical`. Under 480px the small descriptions hide.

## NumberField

```tsx
<NumberField value={seats} onChange={setSeats} min={1} max={20} step={1} aria-label="Koltuk" />
```
− / + buttons (hold to repeat). The number nudges up or down on each step; the pressed button fills violet and its icon squashes. At a limit the number bounces back, the repeat stops and the button disables. Wrap it in `.kl-w-sm` in forms.
```html
<div class="kl-number kl-w-sm">
  <button class="kl-number-btn" type="button" data-kl-dec aria-label="Azalt"><svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button>
  <input id="seats" type="number" value="3" min="1" max="20">
  <button class="kl-number-btn" type="button" data-kl-inc aria-label="Artır"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></button>
</div>
```
For a wide range where the exact value matters less, use `Slider` instead.

## Tag, TagInput

```tsx
<Tag onRemove={() => remove(t)}>tasarım</Tag>
<TagInput value={tags} onChange={setTags} placeholder="Etiket ekle…" aria-label="Etiketler" />
```
Enter or comma adds, Backspace on an empty input removes the last, duplicates are ignored.
```html
<span class="kl-tag"><span>tasarım</span><button class="kl-tag-x" type="button" data-kl-dismiss aria-label="tasarım kaldır"><svg …/></button></span>

<div class="kl-tag-input" data-name="tags">
  <span class="kl-tag"><span>tauri</span><button class="kl-tag-x" type="button"><svg …/></button></span>
  <input placeholder="Etiket ekle" aria-label="Etiketler">
</div>
```
`data-name` keeps a hidden input (comma separated) for forms; the wrapper fires `kl-change` with `detail.tags`. Tags are a lavender wash (a value), chips are toggles (a filter): do not swap them.

## Drawer

```tsx
<Drawer open={open} onClose={() => setOpen(false)} title="Proje" side="end"
  footer={<><Button size="sm" variant="ghost" onClick={close}>Vazgeç</Button><Button size="sm" variant="primary">Kaydet</Button></>}>
  …form…
</Drawer>
```
Native `<dialog>` side sheet (Esc, backdrop click, focus trap come free). `side="start"` opens from the left.
```html
<dialog class="kl-drawer" id="detail" aria-labelledby="detail-t">
  <div class="kl-drawer-head"><h2 class="kl-drawer-title" id="detail-t">Proje</h2>
    <button class="kl-btn is-ghost is-icon is-sm" type="button" data-kl-close aria-label="Kapat">…</button></div>
  <div class="kl-drawer-body">…</div>
  <div class="kl-drawer-foot">…</div>
</dialog>
<button class="kl-btn" type="button" data-kl-open="detail">Aç</button>
```
Use it for details of a row and for edit forms longer than a modal should hold. Confirmations stay in `Modal`.

## CommandPalette

```tsx
<CommandPalette open={open} onOpenChange={setOpen} items={[
  { id: "new", group: "İşlemler", label: "Yeni proje", icon: <Plus />, shortcut: "Ctrl N", keywords: "ekle oluştur", onSelect: create },
  { id: "p1", group: "Projeler", label: "zihin", onSelect: () => go("zihin") },
]} />
```
Ctrl/Cmd+K toggles it (`hotkey`, `null` to turn off). Filtering matches label + keywords and ignores accents and Turkish case (ı/i, ş/s). Keep items with the same `group` next to each other.
```html
<dialog class="kl-cmd" id="cmd" data-kl-hotkey="k" aria-label="Komut paleti">
  <div class="kl-cmd-search"><svg class="kl-ico">…</svg><input class="kl-cmd-input" placeholder="Komut ara…" aria-label="Komut ara"></div>
  <div class="kl-cmd-list">
    <div class="kl-cmd-group">İşlemler</div>
    <button class="kl-cmd-item" type="button" data-keywords="ekle">…Yeni proje<kbd>Ctrl N</kbd></button>
  </div>
  <p class="kl-cmd-empty" hidden>Sonuç yok.</p>
  <div class="kl-cmd-foot" aria-hidden="true">…</div>
</dialog>
```
Choosing an item closes the palette (`data-kl-keep` on an item keeps it open). Any desktop (Tauri) app with more than a handful of screens should have one; show the shortcut next to a search button in the header so people find it.

## Stat

```tsx
<div className="kl-stats">
  <Stat loud label="Aktif kullanıcı" value="2.481" icon={<Users />} trend="up" delta="%12" note="geçen haftaya göre" />
  <Stat label="Yanıt" value="1,8" unit="sn" trend="down" delta="%9" note="yavaşladı" />
</div>
```
KPI tile: label, big italic number, a coloured delta (`--kl-ok-text` / `--kl-bad-text`). The value pops when it changes. `loud` fills one tile violet: at most one per row, and only for the number the screen is about.
```html
<div class="kl-stats">
  <div class="kl-stat">
    <div class="kl-stat-head"><span class="kl-stat-label">Gelir</span><span class="kl-stat-ic"><svg class="kl-ico">…</svg></span></div>
    <p class="kl-stat-value">₺84,2<small>bin</small></p>
    <span class="kl-stat-delta is-up"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>%4,1 <span>bu ay</span></span>
  </div>
</div>
```
Three or four tiles in a row; pairs on phones. Write numbers the user's way (Turkish: `2.481`, `84,2`).

## Timeline

```tsx
<Timeline items={[
  { key: "1", avatar: "Ayşe Yılmaz", title: <><b>Ayşe</b> inceleme istedi</>, time: "5 dk önce", children: "Alıntı ya da yorum" },
  { key: "2", tone: "ok", icon: <Check />, title: <><b>zihin</b> yayına alındı</>, time: "1 saat önce" },
]} />
```
```html
<ol class="kl-timeline">
  <li class="kl-tl-item"><span class="kl-tl-dot is-ok" aria-hidden="true"><svg class="kl-ico">…</svg></span>
    <div class="kl-tl-body"><p class="kl-tl-title"><b>zihin</b> yayına alındı</p><span class="kl-tl-time">1 saat önce</span>
      <div class="kl-tl-card">optional quote or detail</div></div></li>
</ol>
```
Dot tones: `is-pri`, `is-ok`, `is-bad`, `is-warn`, or `kl-avatar` for a person. Bold the actor or object, keep the verb dim.

## Dropzone

```tsx
<Dropzone multiple accept="image/*" hint="PNG ya da JPG · en fazla 10 MB" onFiles={(files) => upload(files)} />
```
A real `<input type=file>` inside a label, so click, keyboard and drop all work. Dragging files over it turns it solid and lifts it; chosen files show as tags.
```html
<label class="kl-drop">
  <input type="file" multiple>
  <span class="kl-drop-icon"><svg class="kl-ico">…</svg></span>
  <span class="kl-drop-title">Dosyaları buraya bırak ya da <u>seç</u></span>
  <span class="kl-drop-hint">PNG, JPG · en fazla 10 MB</span>
  <span class="kl-tags kl-drop-files"></span>
</label>
```
Plain HTML: dropped files land in `input.files` and fire `change`. Always say the allowed types and size in the hint.

## CodeBlock

```tsx
<CodeBlock title="terminal" code={"npm i @fontsource/nunito"} />
```
```html
<div class="kl-codeblock">
  <div class="kl-codeblock-head"><span class="kl-codeblock-name">terminal</span>
    <button class="kl-btn is-ghost is-icon is-sm" type="button" data-kl-copy aria-label="Kopyala">…</button></div>
  <pre><code>npm i @fontsource/nunito</code></pre>
</div>
```
`data-kl-copy` copies the block's `<pre>`, or `data-kl-copy="id"` copies that element's value or text. The icon turns into a tick for 1.4 s. No syntax colouring (it would add colours outside the palette).

## Icons

The kit has no icon dependency. In React use `lucide-react` with `strokeWidth={2.75}` at 18px (16 in dense spots, 20 in the tab bar). In plain HTML use inline SVG with `class="kl-ico"` (stroke = currentColor). No emoji as icons.

## Hooks

- `useTheme(storageKey?)` → `{ mode, setMode, toggle }`; sets `data-theme` on `<html>`, follows the OS until the user picks.
- `useSquash<T>(opts?)` → ref; press squash + release overshoot on any element (`low`, `wide`, `kick`, `triggerRef`, `disabled`).
- `useSpringVar<T>(name, target, opts?)` → `[ref, springRef]`; drives a CSS variable toward `target`.
- `pop(el, { amount })` → one squash-and-settle, e.g. when something lands.
