// NS Design motion core. No dependencies, no framework.
// Springs (not easings) for anything the hand moves. One shared rAF loop that
// stops itself when every spring has settled, so an idle page costs nothing.
//
// Low level (used by the React kit too):
//   new Spring(x, { stiffness, damping })   .to, .x, .v, .step(dt)
//   squash(el, opts)                         press = squash, release = overshoot
//   springVar(el, "--kl-t", opts)            drives a CSS variable (+ a stretch var from speed)
// Plain HTML convenience:
//   bind(root)    wires every .kl-* control under root; returns an unbind function
//   toast(msg, { tone, timeout })
//   setProgress(el, value)
//   setStep(list, index)

export const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ spring */
export class Spring {
  /** precision: how close counts as settled, in the spring's own units (use ~0.05 for px). */
  constructor(x = 0, { stiffness = 420, damping = 22, precision = 0.0005 } = {}) {
    this.x = x; this.to = x; this.v = 0;
    this.k = stiffness; this.c = damping; this.p = precision;
  }
  step(dt) {
    const a = -this.k * (this.x - this.to) - this.c * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
  }
  get settled() { return Math.abs(this.x - this.to) < this.p && Math.abs(this.v) < this.p * 10; }
  snap(x = this.to) { this.x = this.to = x; this.v = 0; }
}

/* ------------------------------------------------------------- the clock */
const jobs = new Set(); // { spring, frame }
let raf = 0, last = 0;
function loop(t) {
  const dt = Math.min((t - last) / 1000 || 1 / 60, 1 / 30); last = t;
  for (const job of jobs) {
    // small fixed sub-steps keep stiff springs stable
    for (let i = 0; i < 2; i++) job.spring.step(dt / 2);
    if (job.spring.settled) { job.spring.snap(); job.frame(job.spring); jobs.delete(job); }
    else job.frame(job.spring);
  }
  raf = jobs.size ? requestAnimationFrame(loop) : 0;
}
/** Run frame(spring) every frame until the spring settles. Returns a stop function. */
export function drive(spring, frame) {
  for (const j of jobs) if (j.spring === spring) { j.frame = frame; wake(); return () => jobs.delete(j); }
  const job = { spring, frame };
  jobs.add(job); wake();
  return () => jobs.delete(job);
}
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }

/* ---------------------------------------------------------------- squash */
/**
 * Press squashes el (keeping volume: flatter = wider), release overshoots and settles.
 * Drives the CSS `scale` property only, so CSS keeps `translate` for the press-into-shadow.
 * opts: low (scaleY while held, .86), wide (width gained per unit of squash, .45),
 *       kick (release velocity, 3.2), trigger (element that receives the events, default el)
 */
export function squash(el, { low = 0.86, wide = 0.45, kick = 3.2, trigger = el, stiffness = 520, damping = 17 } = {}) {
  if (!el) return () => {};
  const s = new Spring(1, { stiffness, damping });
  let held = false;
  const paint = () => {
    const sy = s.x, sx = 1 + (1 - sy) * wide;
    el.style.scale = Math.abs(sy - 1) < 0.001 ? "" : `${sx.toFixed(4)} ${sy.toFixed(4)}`;
  };
  const off = () => trigger.disabled || el.disabled || trigger.getAttribute("aria-disabled") === "true" || reducedMotion();
  const press = () => { if (off()) return; held = true; s.to = low; drive(s, paint); };
  const release = () => { if (!held) return; held = false; s.to = 1; s.v += kick; drive(s, paint); };
  const onDown = (e) => { if (e.button === 0) press(); };
  const onKeyDown = (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) press(); };
  const onKeyUp = (e) => { if (e.key === " " || e.key === "Enter") release(); };
  trigger.addEventListener("pointerdown", onDown);
  trigger.addEventListener("pointerup", release);
  trigger.addEventListener("pointercancel", release);
  trigger.addEventListener("pointerleave", release);
  trigger.addEventListener("keydown", onKeyDown);
  trigger.addEventListener("keyup", onKeyUp);
  trigger.addEventListener("blur", release);
  return () => {
    trigger.removeEventListener("pointerdown", onDown);
    trigger.removeEventListener("pointerup", release);
    trigger.removeEventListener("pointercancel", release);
    trigger.removeEventListener("pointerleave", release);
    trigger.removeEventListener("keydown", onKeyDown);
    trigger.removeEventListener("keyup", onKeyUp);
    trigger.removeEventListener("blur", release);
    el.style.scale = "";
  };
}

/** One-off squash-and-overshoot, e.g. when something lands. */
export function pop(el, { amount = 0.18, wide = 0.45 } = {}) {
  if (!el || reducedMotion()) return;
  const s = new Spring(1 - amount, { stiffness: 520, damping: 15 });
  s.to = 1;
  drive(s, () => { const sy = s.x; el.style.scale = Math.abs(sy - 1) < 0.001 ? "" : `${(1 + (1 - sy) * wide).toFixed(4)} ${sy.toFixed(4)}`; });
}

/* ------------------------------------------------------------- springVar */
/**
 * Drives a CSS custom property on el with a spring. Also writes a stretch variable
 * (0..1, from the spring's speed) so CSS can smear fast moves and keep slow ones still.
 * Adds .kl-sprung to el, which turns off the CSS transition fallback.
 * opts: initial, unit ("" | "px"), stiffness, damping, stretchVar ("--kl-s" | null), stretchK
 */
export function springVar(el, name, { initial = 0, unit = "", stiffness = 380, damping = 20, stretchVar = "--kl-s", stretchK = 0.1 } = {}) {
  const s = new Spring(initial, { stiffness, damping, precision: unit === "px" ? 0.05 : 0.0005 });
  const paint = () => {
    el.style.setProperty(name, s.x.toFixed(4) + unit);
    if (stretchVar) el.style.setProperty(stretchVar, Math.min(Math.abs(s.v) * stretchK, 1).toFixed(4));
  };
  el.classList.add("kl-sprung");
  paint();
  return {
    spring: s,
    get value() { return s.x; },
    set(target, { instant = false, kick = 0 } = {}) {
      if (instant || reducedMotion()) { s.snap(target); paint(); return; }
      s.to = target; s.v += kick; drive(s, paint);
    },
    destroy() {
      s.snap(); el.classList.remove("kl-sprung");
      el.style.removeProperty(name); if (stretchVar) el.style.removeProperty(stretchVar);
    },
  };
}

/* ============================================ plain HTML bindings (bind) */

export function bindSwitch(label) {
  const input = label.querySelector("input"), track = label.querySelector(".kl-switch-track");
  if (!input || !track) return () => {};
  const t = springVar(track, "--kl-t", { initial: input.checked ? 1 : 0, stiffness: 340, damping: 19, stretchK: 0.06 });
  const on = () => t.set(input.checked ? 1 : 0);
  input.addEventListener("change", on);
  return () => { input.removeEventListener("change", on); t.destroy(); };
}

export function bindCheck(label) {
  const box = label.querySelector(".kl-check-box"), input = label.querySelector("input");
  if (!box || !input) return () => {};
  const un = squash(box, { trigger: label, low: 0.78, wide: 0.5, kick: 3.6 });
  const onChange = () => { if (input.checked) pop(box, { amount: 0.12 }); };
  input.addEventListener("change", onChange);
  return () => { un(); input.removeEventListener("change", onChange); };
}

/** Radios: each dot gets a spring; a change in the group updates every dot of that name. */
const radioVars = new WeakMap();
export function bindRadio(input) {
  const dot = input.parentElement?.querySelector(".kl-radio-dot");
  if (!dot) return () => {};
  const d = springVar(dot, "--kl-d", { initial: input.checked ? 1 : 0, stiffness: 520, damping: 16, stretchVar: null });
  radioVars.set(input, d);
  const onChange = () => {
    const scope = input.form || document;
    for (const r of scope.querySelectorAll(`input[type=radio][name="${CSS.escape(input.name)}"]`)) {
      const v = radioVars.get(r); if (v) v.set(r.checked ? 1 : 0);
    }
  };
  input.addEventListener("change", onChange);
  return () => { input.removeEventListener("change", onChange); d.destroy(); radioVars.delete(input); };
}

/**
 * Tabs: role=tab buttons inside .kl-tabs; a sliding indicator on springs; arrow keys.
 * With data-kl-segmented on .kl-tabs it is a segmented control instead (radiogroup / radio / aria-checked).
 */
export function bindTabs(list, { onChange } = {}) {
  const tabs = [...list.querySelectorAll(".kl-tab")];
  if (!tabs.length) return () => {};
  const seg = list.hasAttribute("data-kl-segmented");
  const ROLE = seg ? "radio" : "tab", ATTR = seg ? "aria-checked" : "aria-selected";
  list.setAttribute("role", seg ? "radiogroup" : "tablist");
  let ind = list.querySelector(".kl-tabs-ind");
  const made = !ind;
  if (made) { ind = document.createElement("span"); ind.className = "kl-tabs-ind"; ind.setAttribute("aria-hidden", "true"); list.prepend(ind); }
  const x = springVar(ind, "--kl-x", { unit: "px", stiffness: 330, damping: 24, stretchK: 0.0007 });
  const w = springVar(ind, "--kl-w", { unit: "px", stiffness: 330, damping: 26, stretchVar: null });
  const current = () => Math.max(0, tabs.findIndex((t) => t.getAttribute(ATTR) === "true"));
  const place = (instant) => { const t = tabs[current()]; x.set(t.offsetLeft, { instant }); w.set(t.offsetWidth, { instant }); };
  const select = (i, focus) => {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute("role", ROLE);
      t.setAttribute(ATTR, String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = t.getAttribute("aria-controls") && document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
    if (focus) tabs[i].focus();
    place(false);
    onChange?.(i, tabs[i]);
    list.dispatchEvent(new CustomEvent("kl-change", { detail: { index: i, tab: tabs[i] }, bubbles: true }));
  };
  const onClick = (e) => { const i = tabs.indexOf(e.target.closest(".kl-tab")); if (i >= 0 && i !== current()) select(i); };
  const onKey = (e) => {
    const i = current(), n = tabs.length;
    const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (j !== undefined) { e.preventDefault(); select(j, true); }
  };
  list.addEventListener("click", onClick);
  list.addEventListener("keydown", onKey);
  // initial state without animation, and re-snap on resize / font load
  tabs.forEach((t, j) => { t.setAttribute("role", ROLE); t.tabIndex = j === current() ? 0 : -1; });
  place(true);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => place(true)) : null;
  ro?.observe(list);
  document.fonts?.ready.then(() => place(true));
  return () => { list.removeEventListener("click", onClick); list.removeEventListener("keydown", onKey); ro?.disconnect(); x.destroy(); w.destroy(); if (made) ind.remove(); };
}

const progressVars = new WeakMap();
/** Set a .kl-progress bar to 0..1 on a spring (with a little overshoot). */
export function setProgress(el, value) {
  let v = progressVars.get(el);
  if (!v) { v = springVar(el, "--kl-v", { initial: 0, stiffness: 160, damping: 15, stretchVar: null }); progressVars.set(el, v); }
  const clamped = Math.max(0, Math.min(1, value));
  v.set(clamped);
  const bar = el.getAttribute("role") === "progressbar" ? el : el.querySelector("[role=progressbar]");
  bar?.setAttribute("aria-valuenow", String(Math.round(clamped * 100)));
}

/** Range inputs: keeps the filled part of the track in sync (--kl-p, 0..1). */
export function bindSlider(input) {
  const on = () => {
    const min = +input.min || 0, max = input.max === "" ? 100 : +input.max;
    input.style.setProperty("--kl-p", String((+input.value - min) / (max - min || 1)));
  };
  on(); input.addEventListener("input", on);
  return () => input.removeEventListener("input", on);
}

/* -------------------------------------------------------------- popovers */
let uidSeq = 0;
/** Opens a .kl-pop under its anchor, flipping it up when there is no room below. */
export function showPop(pop, anchor) {
  pop.hidden = false;
  pop.classList.remove("is-leaving", "is-up");
  const r = anchor.getBoundingClientRect(), h = pop.offsetHeight;
  const below = innerHeight - r.bottom, above = r.top;
  if (below < h + 16 && above > below) pop.classList.add("is-up");
}
/** Closes a .kl-pop by shrinking it, then hides it. */
export function hidePop(pop) {
  if (pop.hidden) return;
  if (reducedMotion()) { pop.hidden = true; return; }
  pop.classList.add("is-leaving");
  const done = () => { if (pop.classList.contains("is-leaving")) { pop.hidden = true; pop.classList.remove("is-leaving"); } };
  pop.addEventListener("animationend", done, { once: true });
  setTimeout(done, 220);
}

const CHECK_SVG = '<svg class="kl-option-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const CHEV_SVG = '<svg class="kl-select-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

/**
 * Turns a native select.kl-select into the themed listbox. The native select stays in the
 * DOM (hidden) and keeps the value, so forms, `change` listeners and `select.value` still work.
 * Keys: arrows, Home/End, Enter/Space, Esc, Tab, and type-ahead.
 */
export function bindSelect(select) {
  const uid = "kls" + ++uidSeq;
  const wrap = document.createElement("div");
  wrap.className = "kl-select-wrap";
  select.before(wrap); wrap.append(select);

  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "kl-select-trigger";
  btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", uid);
  btn.innerHTML = `<span class="kl-select-value"></span>${CHEV_SVG}`;
  const origId = select.id;
  if (origId) { select.id = origId + "-native"; btn.id = origId; }
  for (const a of ["aria-label", "aria-describedby", "aria-invalid"]) if (select.hasAttribute(a)) btn.setAttribute(a, select.getAttribute(a));
  btn.disabled = select.disabled;

  const list = document.createElement("ul");
  list.className = "kl-pop"; list.id = uid; list.hidden = true; list.setAttribute("role", "listbox");
  const label = origId && document.querySelector(`label[for="${CSS.escape(origId)}"]`);
  if (label) { label.id ||= uid + "-label"; list.setAttribute("aria-labelledby", label.id); }

  select.classList.add("is-enhanced"); select.tabIndex = -1; select.setAttribute("aria-hidden", "true");
  wrap.append(btn, list);
  const unsquash = squash(btn, { low: 0.94, wide: 0.25 });

  let active = 0, typed = "", typedAt = 0;
  const isOpen = () => btn.getAttribute("aria-expanded") === "true";
  const render = () => {
    list.replaceChildren(...[...select.options].map((o, i) => {
      const li = document.createElement("li");
      li.className = "kl-option"; li.id = `${uid}-${i}`; li.dataset.index = i;
      li.setAttribute("role", "option"); li.setAttribute("aria-selected", String(i === select.selectedIndex));
      if (o.disabled) li.setAttribute("aria-disabled", "true");
      li.innerHTML = `<span class="kl-option-text"></span>${CHECK_SVG}`;
      li.firstChild.textContent = o.textContent;
      return li;
    }));
  };
  const sync = () => {
    const o = select.options[select.selectedIndex];
    btn.querySelector(".kl-select-value").textContent = o ? o.textContent : "";
    btn.classList.toggle("is-placeholder", !o || o.value === "");
  };
  const setActive = (i, dir = 1) => {
    const n = select.options.length;
    i = Math.max(0, Math.min(n - 1, i));
    // skip disabled options in the direction of travel; stay put if there is nothing further
    while (select.options[i]?.disabled) { const k = i + dir; if (k < 0 || k >= n) { i = active; break; } i = k; }
    active = i;
    [...list.children].forEach((li, j) => li.toggleAttribute("data-active", j === active));
    btn.setAttribute("aria-activedescendant", `${uid}-${active}`);
    list.children[active]?.scrollIntoView({ block: "nearest" });
  };
  const outside = (e) => { if (!wrap.contains(e.target)) close(); };
  const open = () => {
    if (btn.disabled || isOpen()) return;
    render(); btn.setAttribute("aria-expanded", "true"); showPop(list, btn); setActive(select.selectedIndex);
    document.addEventListener("pointerdown", outside, true);
  };
  function close() {
    if (!isOpen()) return;
    btn.setAttribute("aria-expanded", "false"); btn.removeAttribute("aria-activedescendant");
    hidePop(list); document.removeEventListener("pointerdown", outside, true);
  }
  const choose = (i) => {
    const o = select.options[i]; if (!o || o.disabled) return;
    const changed = select.selectedIndex !== i;
    select.selectedIndex = i; sync(); close(); btn.focus();
    if (changed) { select.dispatchEvent(new Event("input", { bubbles: true })); select.dispatchEvent(new Event("change", { bubbles: true })); }
  };
  const onKey = (e) => {
    if (!isOpen()) { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); open(); } return; }
    const n = select.options.length;
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); setActive(active + 1); break;
      case "ArrowUp": e.preventDefault(); setActive(active - 1, -1); break;
      case "Home": e.preventDefault(); setActive(0); break;
      case "End": e.preventDefault(); setActive(n - 1, -1); break;
      case "Enter": case " ": e.preventDefault(); choose(active); break;
      case "Escape": e.preventDefault(); close(); break;
      case "Tab": close(); break;
      default:
        if (e.key.length === 1) {
          const now = Date.now(); typed = (now - typedAt > 700 ? "" : typed) + e.key.toLocaleLowerCase(); typedAt = now;
          const j = [...select.options].findIndex((o) => o.textContent.trim().toLocaleLowerCase().startsWith(typed));
          if (j >= 0) setActive(j);
        }
    }
  };
  const onClick = () => (isOpen() ? close() : open());
  const onMove = (e) => { const li = e.target.closest(".kl-option"); if (li) setActive(+li.dataset.index); };
  const onDown = (e) => e.preventDefault(); // keep focus on the trigger
  const onPick = (e) => { const li = e.target.closest(".kl-option"); if (li) choose(+li.dataset.index); };
  btn.addEventListener("click", onClick);
  btn.addEventListener("keydown", onKey);
  list.addEventListener("pointermove", onMove);
  list.addEventListener("mousedown", onDown);
  list.addEventListener("click", onPick);
  select.addEventListener("change", sync);
  sync();
  return () => {
    close(); unsquash(); select.removeEventListener("change", sync);
    select.classList.remove("is-enhanced"); select.removeAttribute("aria-hidden"); select.tabIndex = 0;
    if (origId) select.id = origId;
    wrap.before(select); wrap.remove();
  };
}

/**
 * Menu: .kl-menu-wrap > button[aria-haspopup=menu] + .kl-pop.kl-menu > .kl-menu-item buttons.
 * Arrow keys move focus, Esc closes, choosing an item closes the menu (its own click handler runs first).
 */
export function bindMenu(wrap) {
  const btn = wrap.querySelector('[aria-haspopup="menu"]'), menu = wrap.querySelector(".kl-menu");
  if (!btn || !menu) return () => {};
  menu.id ||= "klm" + ++uidSeq;
  menu.setAttribute("role", "menu"); menu.hidden = true;
  btn.setAttribute("aria-controls", menu.id); btn.setAttribute("aria-expanded", "false");
  const items = () => [...menu.querySelectorAll(".kl-menu-item:not(:disabled)")];
  menu.querySelectorAll(".kl-menu-item").forEach((i) => { i.setAttribute("role", "menuitem"); i.tabIndex = -1; });
  const isOpen = () => btn.getAttribute("aria-expanded") === "true";
  const outside = (e) => { if (!wrap.contains(e.target)) close(false); };
  const open = (last) => {
    btn.setAttribute("aria-expanded", "true"); showPop(menu, btn);
    const it = items(); (last ? it[it.length - 1] : it[0])?.focus();
    document.addEventListener("pointerdown", outside, true);
  };
  function close(refocus) {
    if (!isOpen()) return;
    btn.setAttribute("aria-expanded", "false"); hidePop(menu);
    document.removeEventListener("pointerdown", outside, true);
    if (refocus) btn.focus();
  }
  const onBtnClick = () => (isOpen() ? close(true) : open(false));
  const onBtnKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); open(false); }
    if (e.key === "ArrowUp") { e.preventDefault(); open(true); }
  };
  const onMenuKey = (e) => {
    const it = items(), i = it.indexOf(document.activeElement);
    const j = { ArrowDown: (i + 1) % it.length, ArrowUp: (i - 1 + it.length) % it.length, Home: 0, End: it.length - 1 }[e.key];
    if (j !== undefined) { e.preventDefault(); it[j].focus(); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "Tab") close(false);
  };
  const onMenuClick = (e) => { if (e.target.closest(".kl-menu-item")) close(true); };
  btn.addEventListener("click", onBtnClick);
  btn.addEventListener("keydown", onBtnKey);
  menu.addEventListener("keydown", onMenuKey);
  menu.addEventListener("click", onMenuClick);
  return () => {
    close(false);
    btn.removeEventListener("click", onBtnClick); btn.removeEventListener("keydown", onBtnKey);
    menu.removeEventListener("keydown", onMenuKey); menu.removeEventListener("click", onMenuClick);
  };
}

/** Search field: shows the clear button only when there is text. */
export function bindSearch(wrap) {
  const input = wrap.querySelector("input"), clear = wrap.querySelector(".kl-search-clear");
  if (!input || !clear) return () => {};
  const sync = () => { clear.hidden = !input.value; };
  const onClear = () => { input.value = ""; sync(); input.dispatchEvent(new Event("input", { bubbles: true })); input.focus(); };
  input.addEventListener("input", sync); clear.addEventListener("click", onClear); sync();
  return () => { input.removeEventListener("input", sync); clear.removeEventListener("click", onClear); };
}

/** Shrinks an element away, then removes it (things leave by shrinking, not fading). */
export function shrinkAway(el) {
  if (!el) return;
  if (reducedMotion() || !el.animate) { el.remove(); return; }
  el.animate([{ scale: "1" }, { scale: "1 0" }], { duration: 160, easing: "ease-in" }).finished.then(() => el.remove(), () => el.remove());
}

/* ------------------------------------------------- disclosure / accordion */
/** details.kl-disclosure: the chevron turns on a spring. data-kl-single on .kl-accordion keeps one open. */
export function bindDisclosure(details) {
  const o = springVar(details, "--kl-o", { initial: details.open ? 1 : 0, stiffness: 420, damping: 18, stretchVar: null });
  const onToggle = () => {
    o.set(details.open ? 1 : 0);
    const acc = details.parentElement;
    if (details.open && acc?.matches(".kl-accordion[data-kl-single]"))
      for (const d of acc.querySelectorAll(":scope > details.kl-disclosure[open]")) if (d !== details) d.open = false;
  };
  details.addEventListener("toggle", onToggle);
  return () => { details.removeEventListener("toggle", onToggle); o.destroy(); };
}

/* ------------------------------------------------------------- steps */
/** Marks steps before `index` done and `index` current (pops its dot). */
export function setStep(list, index) {
  [...list.querySelectorAll(":scope > .kl-step")].forEach((s, i) => {
    const was = s.getAttribute("aria-current") === "step";
    s.classList.toggle("is-done", i < index);
    if (i === index) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
    if (i === index && !was) pop(s.querySelector(".kl-step-dot"), { amount: 0.25 });
  });
}

/* ------------------------------------------------------------- number */
/**
 * .kl-number > button[data-kl-dec] + input[type=number] + button[data-kl-inc]. Hold a button to repeat.
 * Motion: the number nudges up (+) or down (-) on one shared spring (--kl-n), so fast repeats stay smooth;
 * the button keeps its full cell (it sits in a clipped field) and only its icon squashes (CSS).
 * At a limit the number bounces back once and the repeat stops.
 */
export function bindNumber(wrap) {
  const input = wrap.querySelector("input"), dec = wrap.querySelector("[data-kl-dec]"), inc = wrap.querySelector("[data-kl-inc]");
  if (!input) return () => {};
  const n = springVar(input, "--kl-n", { stiffness: 600, damping: 22, stretchVar: null });
  const nudge = (v) => { if (reducedMotion()) return; n.spring.v = v; n.set(0); };
  const lim = () => ({ min: input.min === "" ? -Infinity : +input.min, max: input.max === "" ? Infinity : +input.max });
  const limits = () => {
    const v = +input.value, { min, max } = lim();
    if (dec) dec.disabled = input.disabled || v <= min;
    if (inc) inc.disabled = input.disabled || v >= max;
  };
  let hold = 0, rep = 0, held = null;
  const stop = () => {
    clearTimeout(hold); clearInterval(rep); hold = rep = 0;
    held?.classList.remove("is-held"); held = null;
    removeEventListener("pointerup", stop); removeEventListener("pointercancel", stop); removeEventListener("blur", stop);
  };
  /** returns false when the value could not move (at a limit) */
  const step = (dir, repeating) => {
    const before = input.value;
    if (input.value === "") input.value = input.min || "0";
    else dir > 0 ? input.stepUp() : input.stepDown();
    limits();
    if (input.value === before) { nudge(-dir * 18); return false; } // bump into the wall
    nudge(dir * (repeating ? 26 : 40));
    input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  };
  const start = (dir, b) => (e) => {
    if (e.button !== 0 || b.disabled) return;
    e.preventDefault(); stop();
    held = b; b.classList.add("is-held");
    // release is caught on the window: the button can turn disabled under the finger at a limit
    addEventListener("pointerup", stop); addEventListener("pointercancel", stop); addEventListener("blur", stop);
    if (!step(dir, false)) return stop();
    hold = setTimeout(() => { rep = setInterval(() => { if (!step(dir, true)) stop(); }, 70); }, 420);
  };
  const keyStep = (dir) => (e) => { if (e.detail === 0) step(dir, false); }; // keyboard "click"
  const offs = [];
  for (const [b, dir] of [[dec, -1], [inc, 1]]) {
    if (!b) continue;
    const s = start(dir, b), k = keyStep(dir);
    b.addEventListener("pointerdown", s); b.addEventListener("click", k); b.addEventListener("pointerleave", stop);
    offs.push(() => { b.removeEventListener("pointerdown", s); b.removeEventListener("click", k); b.removeEventListener("pointerleave", stop); });
  }
  input.addEventListener("input", limits); limits();
  return () => { stop(); n.destroy(); input.removeEventListener("input", limits); offs.forEach((f) => f()); };
}

/* ------------------------------------------------------------- tag input */
const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function makeTag(text, removeLabel) {
  const t = document.createElement("span");
  t.className = "kl-tag";
  t.innerHTML = `<span></span><button class="kl-tag-x" type="button">${X_SVG}</button>`;
  t.firstChild.textContent = text;
  t.lastChild.setAttribute("aria-label", `${text} ${removeLabel}`);
  return t;
}
/**
 * .kl-tag-input > .kl-tag* + input. Enter or comma adds a tag, Backspace on an empty input removes the last.
 * Emits "kl-change" with detail.tags; with data-name it also keeps a hidden input (comma separated) for forms.
 */
export function bindTagInput(wrap) {
  const input = wrap.querySelector("input:not([type=hidden])");
  if (!input) return () => {};
  const removeLabel = wrap.dataset.removeLabel || "kaldır";
  let hidden = null;
  if (wrap.dataset.name) { hidden = document.createElement("input"); hidden.type = "hidden"; hidden.name = wrap.dataset.name; wrap.append(hidden); }
  const tags = () => [...wrap.querySelectorAll(":scope > .kl-tag:not(.is-gone)")].map((t) => t.firstElementChild?.textContent ?? t.textContent.trim());
  const emit = () => { const list = tags(); if (hidden) hidden.value = list.join(","); wrap.dispatchEvent(new CustomEvent("kl-change", { detail: { tags: list }, bubbles: true })); };
  const remove = (tag) => { tag.classList.add("is-gone"); shrinkAway(tag); emit(); input.focus(); };
  const add = (raw) => {
    const text = raw.trim().replace(/,$/, "").trim();
    if (!text) return;
    if (tags().some((t) => t.toLocaleLowerCase() === text.toLocaleLowerCase())) { pop(wrap.querySelector(":scope > .kl-tag:last-of-type"), { amount: 0.2 }); return; }
    const t = makeTag(text, removeLabel); input.before(t); pop(t, { amount: 0.3 }); emit();
  };
  const onKey = (e) => {
    if ((e.key === "Enter" || e.key === ",") && input.value.trim()) { e.preventDefault(); add(input.value); input.value = ""; }
    else if (e.key === "Backspace" && !input.value) { const all = wrap.querySelectorAll(":scope > .kl-tag:not(.is-gone)"); if (all.length) { e.preventDefault(); remove(all[all.length - 1]); } }
  };
  const onClick = (e) => {
    const x = e.target.closest(".kl-tag-x");
    if (x) { e.preventDefault(); remove(x.closest(".kl-tag")); return; }
    if (e.target === wrap) input.focus();
  };
  // existing tags written in the markup get their remove labels
  wrap.querySelectorAll(":scope > .kl-tag .kl-tag-x").forEach((x) => { if (!x.hasAttribute("aria-label")) x.setAttribute("aria-label", `${x.parentElement.textContent.trim()} ${removeLabel}`); });
  input.addEventListener("keydown", onKey); wrap.addEventListener("click", onClick);
  if (hidden) hidden.value = tags().join(",");
  return () => { input.removeEventListener("keydown", onKey); wrap.removeEventListener("click", onClick); hidden?.remove(); };
}

/* ------------------------------------------------------------- dropzone */
const fmtSize = (n) => (n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1).replace(".", ",") + " MB");
/** label.kl-drop > input[type=file]: drag state, drop sets input.files (and fires change), names go to .kl-drop-files. */
export function bindDrop(label) {
  const input = label.querySelector("input[type=file]"), out = label.querySelector(".kl-drop-files"), icon = label.querySelector(".kl-drop-icon");
  if (!input) return () => {};
  let depth = 0;
  const render = () => {
    if (!out) return;
    out.replaceChildren(...[...input.files].map((f) => { const t = document.createElement("span"); t.className = "kl-tag"; t.textContent = `${f.name} · ${fmtSize(f.size)}`; return t; }));
  };
  const enter = (e) => { if (input.disabled || !e.dataTransfer?.types.includes("Files")) return; e.preventDefault(); if (depth++ === 0) { label.classList.add("is-over"); pop(icon, { amount: 0.2 }); } };
  const over = (e) => { if (label.classList.contains("is-over")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } };
  const leave = () => { if (--depth <= 0) { depth = 0; label.classList.remove("is-over"); } };
  const drop = (e) => {
    if (!label.classList.contains("is-over")) return;
    e.preventDefault(); depth = 0; label.classList.remove("is-over");
    const files = e.dataTransfer.files;
    if (!input.multiple && files.length > 1) { const dt = new DataTransfer(); dt.items.add(files[0]); input.files = dt.files; } else input.files = files;
    pop(label, { amount: 0.06, wide: 0.2 });
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  label.addEventListener("dragenter", enter); label.addEventListener("dragover", over);
  label.addEventListener("dragleave", leave); label.addEventListener("drop", drop);
  input.addEventListener("change", render);
  return () => {
    label.removeEventListener("dragenter", enter); label.removeEventListener("dragover", over);
    label.removeEventListener("dragleave", leave); label.removeEventListener("drop", drop);
    input.removeEventListener("change", render);
  };
}

/* ------------------------------------------------------- command palette */
const norm = (s) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
/**
 * dialog.kl-cmd > .kl-cmd-search > input.kl-cmd-input, .kl-cmd-list > (.kl-cmd-group | button.kl-cmd-item)*, .kl-cmd-empty.
 * Typing filters (label + data-keywords, accent-insensitive), arrows move, Enter runs, choosing closes.
 * data-kl-hotkey="k" on the dialog opens it with Ctrl/Cmd+K.
 */
export function bindCommand(dialog) {
  const input = dialog.querySelector(".kl-cmd-input"), list = dialog.querySelector(".kl-cmd-list"), empty = dialog.querySelector(".kl-cmd-empty");
  if (!input || !list) return () => {};
  const uid = "klc" + ++uidSeq;
  list.id ||= uid; list.setAttribute("role", "listbox");
  input.setAttribute("role", "combobox"); input.setAttribute("aria-controls", list.id); input.setAttribute("aria-expanded", "true"); input.setAttribute("autocomplete", "off");
  const all = () => [...list.querySelectorAll(".kl-cmd-item")];
  all().forEach((b, i) => { b.id ||= `${uid}-${i}`; b.setAttribute("role", "option"); b.tabIndex = -1; });
  list.querySelectorAll(".kl-cmd-group").forEach((g) => g.setAttribute("role", "presentation"));
  let active = null;
  const setActive = (b) => {
    active = b; all().forEach((x) => x.toggleAttribute("data-active", x === b));
    if (b) { input.setAttribute("aria-activedescendant", b.id); b.scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant");
  };
  const visible = () => all().filter((b) => !b.hidden);
  const filter = () => {
    const q = norm(input.value.trim());
    for (const b of all()) b.hidden = !!q && !norm(b.textContent + " " + (b.dataset.keywords || "")).includes(q);
    let group = null, any = false;
    for (const el of list.children) {
      if (el.classList.contains("kl-cmd-group")) { if (group) group.hidden = !any; group = el; any = false; }
      else if (el.classList.contains("kl-cmd-item") && !el.hidden) any = true;
    }
    if (group) group.hidden = !any;
    const v = visible(); if (empty) empty.hidden = v.length > 0;
    setActive(v[0] ?? null);
  };
  const reset = () => { input.value = ""; filter(); requestAnimationFrame(() => input.focus()); };
  const onKey = (e) => {
    const v = visible(), i = v.indexOf(active);
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(v[(i + 1) % v.length] ?? null); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(v[(i - 1 + v.length) % v.length] ?? null); }
    else if (e.key === "Enter" && active) { e.preventDefault(); active.click(); }
  };
  const onMove = (e) => { const b = e.target.closest(".kl-cmd-item"); if (b && b !== active) setActive(b); };
  const onClick = (e) => { const b = e.target.closest(".kl-cmd-item"); if (b && !b.hasAttribute("data-kl-keep")) dialog.close(); };
  const mo = new MutationObserver(() => { if (dialog.open) reset(); });
  mo.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  const hot = dialog.dataset.klHotkey?.toLowerCase();
  const onHot = (e) => {
    if (!hot || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== hot) return;
    e.preventDefault(); if (dialog.open) dialog.close(); else dialog.showModal();
  };
  input.addEventListener("input", filter); input.addEventListener("keydown", onKey);
  list.addEventListener("pointermove", onMove); list.addEventListener("click", onClick);
  document.addEventListener("keydown", onHot);
  filter();
  return () => {
    mo.disconnect(); input.removeEventListener("input", filter); input.removeEventListener("keydown", onKey);
    list.removeEventListener("pointermove", onMove); list.removeEventListener("click", onClick); document.removeEventListener("keydown", onHot);
  };
}

/* ------------------------------------------------------------- copy */
const COPY_DONE = '<svg class="kl-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
/** button[data-kl-copy]: copies the text of #id (its value) or of the nearest .kl-codeblock pre. */
export function bindCopy(btn) {
  const on = async () => {
    const id = btn.dataset.klCopy;
    const src = id ? document.getElementById(id) : btn.closest(".kl-codeblock")?.querySelector("pre");
    if (!src) return;
    try { await navigator.clipboard.writeText(src.value ?? src.textContent); } catch { return; }
    const was = btn.innerHTML, label = btn.getAttribute("aria-label");
    btn.innerHTML = COPY_DONE; btn.setAttribute("aria-label", btn.dataset.doneLabel || "Kopyalandı"); pop(btn, { amount: 0.25 });
    setTimeout(() => { btn.innerHTML = was; if (label) btn.setAttribute("aria-label", label); }, 1400);
  };
  btn.addEventListener("click", on);
  return () => btn.removeEventListener("click", on);
}

/* ---------------------------------------------------------------- toast */
const TOAST_ICON = {
  info: '<path d="M12 8v.01M12 11.5V17"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bad: '<path d="M7 7l10 10M17 7 7 17"/>',
  warn: '<path d="M12 6.5v6.5M12 17v.01"/>',
};
/** Shows a toast. tone: "info" | "ok" | "bad" | "warn". Returns a dismiss function. */
export function toast(message, { tone = "info", timeout = 3800 } = {}) {
  let host = document.querySelector(".kl-toaster");
  if (!host) {
    host = document.createElement("div");
    host.className = "kl-toaster"; host.setAttribute("role", "status"); host.setAttribute("aria-live", "polite");
    document.body.append(host);
  }
  const el = document.createElement("div");
  el.className = `kl-toast${tone === "info" ? "" : " is-" + tone}`;
  el.innerHTML = `<span class="kl-toast-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${TOAST_ICON[tone] || TOAST_ICON.info}</svg></span><span class="kl-toast-msg"></span><button class="kl-toast-x" type="button" aria-label="Kapat">✕</button>`;
  el.querySelector(".kl-toast-msg").textContent = message;
  let gone = false, timer;
  const dismiss = () => {
    if (gone) return; gone = true; clearTimeout(timer);
    el.classList.add("is-leaving");
    el.addEventListener("animationend", () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400);
  };
  el.querySelector(".kl-toast-x").addEventListener("click", dismiss);
  host.append(el);
  if (timeout) timer = setTimeout(dismiss, timeout);
  return dismiss;
}

/* ----------------------------------------------------------------- bind */
// element -> the bindings (selectors) already applied to it. One element can take several,
// e.g. a .kl-btn with data-kl-open gets the squash and the open handler.
const bound = new WeakMap();
/**
 * Wires every NS Design control under root. Safe to call again after adding markup
 * (bindings already applied to an element are skipped). Returns a function that unbinds them all.
 */
export function bind(root = document) {
  const offs = [];
  const each = (sel, fn) => root.querySelectorAll(sel).forEach((el) => {
    let done = bound.get(el);
    if (!done) bound.set(el, (done = new Set()));
    if (done.has(sel)) return;
    done.add(sel);
    const off = fn(el);
    offs.push(() => { off(); done.delete(sel); });
  });
  each(".kl-btn:not([data-kl-static]), [data-kl-squash]", (el) =>
    squash(el, el.classList.contains("is-ghost") ? { low: 0.92 } : el.classList.contains("is-sm") ? { low: 0.84 } : {}));
  each(".kl-page-btn", (el) => squash(el, { low: 0.82, wide: 0.35 }));
  each("details.kl-disclosure", bindDisclosure);
  each(".kl-number", bindNumber);
  each(".kl-tag-input", bindTagInput);
  each("label.kl-drop", bindDrop);
  each("dialog.kl-cmd", bindCommand);
  each("[data-kl-copy]", bindCopy);
  each(".kl-check", bindCheck);
  each(".kl-chip", (el) => squash(el.querySelector(".kl-chip-body"), { trigger: el, low: 0.84, wide: 0.4 }));
  each(".kl-choice", (el) => squash(el.querySelector(".kl-choice-body"), { trigger: el, low: 0.95, wide: 0.2, kick: 2 }));
  each("select.kl-select", bindSelect);
  each(".kl-menu-wrap", bindMenu);
  each(".kl-search", bindSearch);
  each("[data-kl-dismiss]", (el) => {
    const on = () => shrinkAway(el.closest(".kl-alert, .kl-tag, [data-kl-dismissible]"));
    el.addEventListener("click", on); return () => el.removeEventListener("click", on);
  });
  each(".kl-switch", bindSwitch);
  each(".kl-radio > input[type=radio]", bindRadio);
  each(".kl-tabs", (el) => bindTabs(el));
  each("input.kl-slider", bindSlider);
  each(".kl-progress[data-value]", (el) => { setProgress(el, +el.dataset.value); return () => {}; });
  each("[data-kl-open]", (el) => {
    const on = () => document.getElementById(el.dataset.klOpen)?.showModal?.();
    el.addEventListener("click", on); return () => el.removeEventListener("click", on);
  });
  each("dialog.kl-modal, dialog.kl-drawer, dialog.kl-cmd", (d) => {
    const on = (e) => {
      if (e.target.closest("[data-kl-close]")) return d.close();
      if (e.target !== d) return;
      const r = d.getBoundingClientRect(); // a click on the backdrop lands on the dialog, outside its box
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    };
    d.addEventListener("click", on); return () => d.removeEventListener("click", on);
  });
  return () => offs.forEach((f) => f());
}
