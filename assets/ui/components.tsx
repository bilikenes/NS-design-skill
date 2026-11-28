// NS Design React kit. Thin wrappers that render the ui.css class contract and
// drive motion with spring.js. Works with React 18 and 19.
import {
  Children, cloneElement, createContext, forwardRef, Fragment, isValidElement, useCallback, useContext, useEffect, useId, useLayoutEffect,
  useMemo, useRef, useState,
  type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type KeyboardEvent, type ReactElement, type ReactNode,
  type Ref, type RefObject, type TextareaHTMLAttributes,
} from "react";
import { pop, reducedMotion, squash, springVar, type SpringVar, type SpringVarOptions, type SquashOptions, type ToastTone } from "./spring.js";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

function useMergedRef<T>(...refs: (Ref<T> | undefined)[]) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback((node: T | null) => {
    for (const r of refs) {
      if (typeof r === "function") r(node);
      else if (r) (r as { current: T | null }).current = node;
    }
  }, refs);
}

/* ---------- small internal icons (stroke = currentColor) ---------- */
const Svg = ({ d, className }: { d: string; className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const X = "M6 6l12 12M18 6 6 18";

/* ============================================================== hooks */

/** Press squashes, release overshoots. Pass the element to transform; trigger defaults to it. */
export function useSquash<T extends HTMLElement>(opts?: SquashOptions & { triggerRef?: RefObject<HTMLElement | null>; disabled?: boolean }) {
  const ref = useRef<T>(null);
  const { triggerRef, disabled, ...rest } = opts ?? {};
  useEffect(() => {
    if (!ref.current || disabled) return;
    return squash(ref.current, { ...rest, trigger: triggerRef?.current ?? ref.current });
    // options are read once per mount on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);
  return ref;
}

/** Drives CSS variable `name` on the element toward `target` with a spring. */
export function useSpringVar<T extends HTMLElement>(name: string, target: number, opts?: SpringVarOptions) {
  const ref = useRef<T>(null);
  const sv = useRef<SpringVar | null>(null);
  useIso(() => {
    if (!ref.current) return;
    sv.current = springVar(ref.current, name, { ...opts, initial: target });
    return () => { sv.current?.destroy(); sv.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
  useEffect(() => { sv.current?.set(target); }, [target]);
  return [ref, sv] as const;
}

export type Mode = "light" | "dark";
/** Light/dark: follows the OS until the user picks, then remembers. Sets data-theme on <html>. */
export function useTheme(storageKey = "kl-theme") {
  const [mode, setMode] = useState<Mode>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "light" || saved === "dark") return saved;
    } catch { /* storage unavailable */ }
    return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
    try { localStorage.setItem(storageKey, mode); } catch { /* ignore */ }
  }, [mode, storageKey]);
  return { mode, setMode, toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")) };
}

/** Popover lifecycle: stays mounted while it shrinks away, flips up when there is no room below. */
function usePopover(open: boolean, onClose: () => void) {
  const rootRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const popRef = useRef<HTMLElement | null>(null);
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (open) { setMounted(true); setLeaving(false); return; }
    if (!mounted) return;
    if (reducedMotion()) { setMounted(false); return; }
    setLeaving(true);
    const t = setTimeout(() => { setMounted(false); setLeaving(false); }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useIso(() => {
    if (!open || !mounted || !popRef.current || !anchorRef.current) return;
    const r = anchorRef.current.getBoundingClientRect(), h = popRef.current.offsetHeight;
    const below = innerHeight - r.bottom;
    setUp(below < h + 16 && r.top > below);
  }, [open, mounted]);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) close.current(); };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);
  return { rootRef, anchorRef, popRef, mounted, popClass: cx("kl-pop", up && "is-up", leaving && "is-leaving") };
}

/* ============================================================= button */

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  /** square icon-only button; give it aria-label */
  icon?: boolean;
  block?: boolean;
};
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "default", size = "md", icon, block, className, type = "button", disabled, ...rest }, ref,
) {
  const sq = useSquash<HTMLButtonElement>({ low: variant === "ghost" ? 0.92 : size === "sm" ? 0.84 : 0.86, disabled });
  const merged = useMergedRef(ref, sq);
  return (
    <button
      ref={merged}
      type={type}
      disabled={disabled}
      className={cx("kl-btn", variant !== "default" && `is-${variant}`, size !== "md" && `is-${size}`, icon && "is-icon", block && "is-block", className)}
      {...rest}
    />
  );
});

/* =============================================================== menu */

export type MenuItem =
  | { label: ReactNode; onSelect?: () => void; icon?: ReactNode; shortcut?: string; danger?: boolean; disabled?: boolean }
  | { separator: true }
  | { section: ReactNode };

/** Action menu. `trigger` is a Button (usually icon-only with aria-label); it gets the menu wiring. */
export function Menu({ trigger, items, align = "start" }: { trigger: ReactElement; items: MenuItem[]; align?: "start" | "end" }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const p = usePopover(open, () => setOpen(false));
  const enabledItems = () => [...(p.popRef.current?.querySelectorAll<HTMLButtonElement>(".kl-menu-item:not(:disabled)") ?? [])];
  const focusAt = (i: number) => {
    const els = enabledItems();
    els[(i + els.length) % els.length]?.focus();
  };
  const want = useRef<"first" | "last" | null>(null);
  const show = (last = false) => { want.current = last ? "last" : "first"; setOpen(true); };
  // focus an item once the menu is in the DOM
  useEffect(() => {
    if (!open || !p.mounted || !want.current) return;
    focusAt(want.current === "last" ? -1 : 0); want.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, p.mounted]);
  const hide = (refocus: boolean) => { setOpen(false); if (refocus) p.anchorRef.current?.focus(); };
  const onMenuKey = (e: KeyboardEvent) => {
    const els = enabledItems(), i = els.indexOf(document.activeElement as HTMLButtonElement);
    const j = ({ ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: -1 } as Record<string, number>)[e.key];
    if (j !== undefined) { e.preventDefault(); els[(j + els.length) % els.length]?.focus(); }
    else if (e.key === "Escape") { e.preventDefault(); hide(true); }
    else if (e.key === "Tab") hide(false);
  };
  const t = isValidElement<Record<string, unknown>>(trigger) ? trigger : null;
  return (
    <div className="kl-menu-wrap" ref={p.rootRef}>
      {t && cloneElement(t, {
        ref: (el: HTMLElement | null) => { p.anchorRef.current = el; },
        "aria-haspopup": "menu", "aria-expanded": open, "aria-controls": id,
        onClick: () => (open ? hide(true) : show()),
        onKeyDown: (e: KeyboardEvent) => { if (e.key === "ArrowDown") { e.preventDefault(); show(); } if (e.key === "ArrowUp") { e.preventDefault(); show(true); } },
      })}
      {p.mounted && (
        <div ref={(el) => { p.popRef.current = el; }} id={id} role="menu" className={cx(p.popClass, "kl-menu", align === "end" && "is-end")} onKeyDown={onMenuKey}>
          {items.map((it, k) => {
            if ("separator" in it) return <hr key={k} className="kl-menu-sep" />;
            if ("section" in it) return <div key={k} className="kl-menu-label">{it.section}</div>;
            return (
              <button key={k} type="button" role="menuitem" tabIndex={-1}
                className={cx("kl-menu-item", it.danger && "is-danger")} disabled={it.disabled}
                onClick={() => { hide(true); it.onSelect?.(); }}>
                {it.icon}{it.label}{it.shortcut && <kbd>{it.shortcut}</kbd>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ========================================================== surfaces */

export function Card({ loud, flush, className, ...rest }: HTMLAttributes<HTMLDivElement> & { loud?: boolean; flush?: boolean }) {
  return <div className={cx("kl-card", loud && "is-loud", flush && "is-flush", className)} {...rest} />;
}
export function CardHead({ title, description, aside }: { title: ReactNode; description?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="kl-card-head">
      <div><h3 className="kl-card-title">{title}</h3>{description && <p className="kl-card-desc">{description}</p>}</div>
      {aside}
    </div>
  );
}
export function CardFoot(props: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cx("kl-card-foot", props.className)} />;
}

export type Tone = "default" | "quiet" | "pri" | "acc" | "ok" | "bad" | "warn";
export function Badge({ tone = "default", className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cx("kl-badge", tone !== "default" && `is-${tone}`, className)} {...rest} />;
}
export function Kbd(props: HTMLAttributes<HTMLElement>) {
  return <kbd {...props} className={cx("kl-kbd", props.className)} />;
}
export function Avatar({ name, src, size = "md", className }: { name: string; src?: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toLocaleUpperCase();
  return <span className={cx("kl-avatar", size !== "md" && `is-${size}`, className)} title={name}>{src ? <img src={src} alt={name} /> : initials}</span>;
}
/** Overlapping avatars; past `max`, the rest become a "+N" bubble. */
export function AvatarGroup({ children, max = 4 }: { children: ReactNode; max?: number }) {
  const all = Children.toArray(children), shown = all.slice(0, max), more = all.length - shown.length;
  return <span className="kl-avatars">{shown}{more > 0 && <span className="kl-avatar is-more">+{more}</span>}</span>;
}
export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="kl-empty">
      {icon && <span className="kl-empty-icon">{icon}</span>}
      <p className="kl-empty-title">{title}</p>
      {children && <p className="kl-muted kl-small" style={{ margin: 0 }}>{children}</p>}
      {action}
    </div>
  );
}

/* ============================================================== form */

export function Field({ label, hint, error, htmlFor, children }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="kl-field">
      <label className="kl-label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="kl-error" role="alert">{error}</p> : hint ? <p className="kl-hint">{hint}</p> : null}
    </div>
  );
}
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input({ invalid, className, ...rest }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cx("kl-input", className)} {...rest} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(function Textarea({ invalid, className, ...rest }, ref) {
  return <textarea ref={ref} aria-invalid={invalid || undefined} className={cx("kl-textarea", className)} {...rest} />;
});

export function SearchField({ value, onChange, placeholder = "Ara", clearLabel = "Aramayı temizle", ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string; onChange: (v: string) => void; clearLabel?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <label className="kl-search">
      <Svg className="kl-ico" d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" />
      <input ref={ref} className="kl-input" type="search" value={value} placeholder={placeholder} aria-label={rest["aria-label"] ?? placeholder}
        onChange={(e) => onChange(e.target.value)} {...rest} />
      {value && <button className="kl-search-clear" type="button" aria-label={clearLabel} onClick={() => { onChange(""); ref.current?.focus(); }}><Svg d={X} /></button>}
    </label>
  );
}

/** Themed dropdown (the native <select> list cannot be styled). Keys: arrows, Home/End, Enter/Space, Esc, type-ahead. */
export type SelectOption<V extends string = string> = { value: V; label: string; description?: string; icon?: ReactNode; disabled?: boolean };
export function Select<V extends string>({ options, value, onChange, placeholder = "Seç…", id, name, disabled, invalid, "aria-label": ariaLabel }: {
  options: SelectOption<V>[]; value: V | ""; onChange: (v: V) => void; placeholder?: string; id?: string; name?: string;
  disabled?: boolean; invalid?: boolean; "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const p = usePopover(open, () => setOpen(false));
  const btn = useSquash<HTMLButtonElement>({ low: 0.94, wide: 0.25, disabled });
  const mergedBtn = useMergedRef<HTMLButtonElement>(btn, (el) => { p.anchorRef.current = el; });
  const typed = useRef({ s: "", at: 0 });
  const selected = options.find((o) => o.value === value);

  const move = (from: number, dir: 1 | -1) => {
    let i = Math.max(0, Math.min(options.length - 1, from));
    while (options[i]?.disabled) { const k = i + dir; if (k < 0 || k >= options.length) return; i = k; }
    setActive(i);
  };
  const openList = () => {
    if (disabled) return;
    setOpen(true);
    const i = options.findIndex((o) => o.value === value); move(i < 0 ? 0 : i, 1);
  };
  const choose = (i: number) => {
    const o = options[i]; if (!o || o.disabled) return;
    setOpen(false); btn.current?.focus();
    if (o.value !== value) onChange(o.value);
  };
  useEffect(() => {
    if (open) (p.popRef.current?.querySelector(`[data-index="${active}"]`) as HTMLElement | null)?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, open]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openList(); } return; }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); move(active + 1, 1); break;
      case "ArrowUp": e.preventDefault(); move(active - 1, -1); break;
      case "Home": e.preventDefault(); move(0, 1); break;
      case "End": e.preventDefault(); move(options.length - 1, -1); break;
      case "Enter": case " ": e.preventDefault(); choose(active); break;
      case "Escape": e.preventDefault(); setOpen(false); break;
      case "Tab": setOpen(false); break;
      default:
        if (e.key.length === 1) {
          const now = Date.now(), t = typed.current;
          t.s = (now - t.at > 700 ? "" : t.s) + e.key.toLocaleLowerCase(); t.at = now;
          const j = options.findIndex((o) => !o.disabled && o.label.toLocaleLowerCase().startsWith(t.s));
          if (j >= 0) setActive(j);
        }
    }
  };

  return (
    <div className="kl-select-wrap" ref={p.rootRef}>
      <button ref={mergedBtn} id={id} type="button" disabled={disabled}
        className={cx("kl-select-trigger", !selected && "is-placeholder")}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-label={ariaLabel} aria-invalid={invalid || undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())} onKeyDown={onKey}>
        {selected?.icon}
        <span className="kl-select-value">{selected?.label ?? placeholder}</span>
        <svg className="kl-select-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {name && <input type="hidden" name={name} value={value} />}
      {p.mounted && (
        <ul ref={(el) => { p.popRef.current = el; }} id={listId} role="listbox" className={p.popClass} aria-label={ariaLabel}>
          {options.map((o, i) => (
            <li key={o.value} id={`${listId}-${i}`} data-index={i} role="option" className="kl-option"
              aria-selected={o.value === value} aria-disabled={o.disabled || undefined} data-active={i === active || undefined}
              onPointerMove={() => !o.disabled && setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(i)}>
              {o.icon}
              <span className="kl-option-text">{o.label}{o.description && <small>{o.description}</small>}</span>
              <svg className="kl-option-check" viewBox="0 0 24 24" aria-hidden="true"><path d={CHECK} /></svg>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type Toggle = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "type" | "checked"> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
};

export function Checkbox({ checked, onChange, children, className, ...rest }: Toggle) {
  const labelRef = useRef<HTMLLabelElement>(null);
  const box = useSquash<HTMLSpanElement>({ triggerRef: labelRef, low: 0.78, wide: 0.5, kick: 3.6, disabled: rest.disabled });
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (checked) pop(box.current, { amount: 0.12 }); }, [checked, box]);
  return (
    <label ref={labelRef} className={cx("kl-check", className)}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} {...rest} />
      <span ref={box} className="kl-check-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7" /></svg></span>
      {children}
    </label>
  );
}

export function Switch({ checked, onChange, children, between, className, ...rest }: Toggle & { between?: boolean }) {
  const [track] = useSpringVar<HTMLSpanElement>("--kl-t", checked ? 1 : 0, { stiffness: 340, damping: 19, stretchK: 0.06 });
  return (
    <label className={cx("kl-switch", between && "is-between", className)}>
      {between && children}
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} {...rest} />
      <span ref={track} className="kl-switch-track"><span className="kl-switch-knob" /></span>
      {!between && children}
    </label>
  );
}

/** Multi-select pill for filters and tags. */
export function Chip({ checked, onChange, children, ...rest }: Toggle) {
  const labelRef = useRef<HTMLLabelElement>(null);
  const body = useSquash<HTMLSpanElement>({ triggerRef: labelRef, low: 0.84, wide: 0.4, disabled: rest.disabled });
  return (
    <label ref={labelRef} className="kl-chip">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} {...rest} />
      <span ref={body} className="kl-chip-body"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7" /></svg>{children}</span>
    </label>
  );
}

function RadioItem({ name, value, checked, disabled, onSelect, children }: { name: string; value: string; checked: boolean; disabled?: boolean; onSelect: (v: string) => void; children: ReactNode }) {
  const [dot] = useSpringVar<HTMLSpanElement>("--kl-d", checked ? 1 : 0, { stiffness: 520, damping: 16, stretchVar: null });
  return (
    <label className="kl-radio">
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onSelect(value)} />
      <span ref={dot} className="kl-radio-dot" />
      {children}
    </label>
  );
}
export function RadioGroup<V extends string>({ legend, name, value, options, onChange, disabled }: {
  legend?: ReactNode; name?: string; value: V; options: { value: V; label: ReactNode; disabled?: boolean }[]; onChange: (v: V) => void; disabled?: boolean;
}) {
  const auto = useId();
  return (
    <fieldset className="kl-radio-group" disabled={disabled}>
      {legend && <legend>{legend}</legend>}
      {options.map((o) => (
        <RadioItem key={o.value} name={name ?? auto} value={o.value} checked={o.value === value} disabled={o.disabled} onSelect={(v) => onChange(v as V)}>{o.label}</RadioItem>
      ))}
    </fieldset>
  );
}

/** Selectable tile for an important choice. type="radio" (default, give the group a shared name) or "checkbox". */
export function ChoiceCard({ type = "radio", checked, onChange, title, description, icon, name, disabled }: {
  type?: "radio" | "checkbox"; checked: boolean; onChange: (checked: boolean) => void; title: ReactNode; description?: ReactNode;
  icon?: ReactNode; name?: string; disabled?: boolean;
}) {
  const labelRef = useRef<HTMLLabelElement>(null);
  const body = useSquash<HTMLSpanElement>({ triggerRef: labelRef, low: 0.95, wide: 0.2, kick: 2, disabled });
  return (
    <label ref={labelRef} className="kl-choice">
      <input type={type} name={name} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span ref={body} className="kl-choice-body">
        {icon && <span className="kl-choice-icon">{icon}</span>}
        <span><span className="kl-choice-title">{title}</span>{description && <span className="kl-choice-desc">{description}</span>}</span>
        <span className="kl-choice-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={CHECK} /></svg></span>
      </span>
    </label>
  );
}
export function ChoiceGroup({ children, "aria-label": ariaLabel, multi }: { children: ReactNode; "aria-label"?: string; multi?: boolean }) {
  return <div className="kl-choices" role={multi ? "group" : "radiogroup"} aria-label={ariaLabel}>{children}</div>;
}

/** Settings-style list. Holds ListOption rows (a choice with a tick) or Setting rows (label + control). */
export function ListGroup({ children, "aria-label": ariaLabel, radio }: { children: ReactNode; "aria-label"?: string; radio?: boolean }) {
  return <div className="kl-list" role={radio ? "radiogroup" : "group"} aria-label={ariaLabel}>{children}</div>;
}
export function ListOption({ type = "radio", name, checked, onChange, label, description, disabled }: {
  type?: "radio" | "checkbox"; name?: string; checked: boolean; onChange: (checked: boolean) => void; label: ReactNode; description?: ReactNode; disabled?: boolean;
}) {
  return (
    <label className="kl-list-option">
      <input type={type} name={name} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="kl-list-text">{label}{description && <small>{description}</small>}</span>
      <svg className="kl-list-tick" viewBox="0 0 24 24" aria-hidden="true"><path d={CHECK} /></svg>
    </label>
  );
}
/** A settings row: label (+ description) on the left, any control on the right. */
export function Setting({ label, description, children }: { label: ReactNode; description?: ReactNode; children: ReactNode }) {
  return <div className="kl-setting"><span className="kl-setting-text">{label}{description && <small>{description}</small>}</span>{children}</div>;
}

export function Slider({ value, onChange, min = 0, max = 100, step = 1, className, style, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number;
}) {
  const p = (value - min) / (max - min || 1);
  return (
    <input type="range" className={cx("kl-slider", className)} min={min} max={max} step={step} value={value} {...rest}
      onChange={(e) => onChange(+e.target.value)} style={{ ...style, ["--kl-p" as string]: p }} />
  );
}

/* ============================================== tabs / segmented control */

type SlideItem<V> = { value: V; label: ReactNode; icon?: ReactNode; panelId?: string };
function SlideGroup<V extends string>({ items, value, onChange, block, size, segmented, ariaLabel }: {
  items: SlideItem<V>[]; value: V; onChange: (v: V) => void; block?: boolean; size?: "sm" | "md"; segmented?: boolean; ariaLabel?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<V, HTMLButtonElement>());
  const ind = useRef<HTMLSpanElement>(null);
  const springs = useRef<{ x: SpringVar; w: SpringVar } | null>(null);

  const place = useCallback((instant: boolean) => {
    const t = itemRefs.current.get(value);
    if (t && springs.current) { springs.current.x.set(t.offsetLeft, { instant }); springs.current.w.set(t.offsetWidth, { instant }); }
  }, [value]);
  useIso(() => {
    if (!ind.current) return;
    springs.current = {
      x: springVar(ind.current, "--kl-x", { unit: "px", stiffness: 330, damping: 24, stretchK: 0.0007 }),
      w: springVar(ind.current, "--kl-w", { unit: "px", stiffness: 330, damping: 26, stretchVar: null }),
    };
    return () => { springs.current?.x.destroy(); springs.current?.w.destroy(); springs.current = null; };
  }, []);
  const mounted = useRef(false);
  useIso(() => { place(!mounted.current); mounted.current = true; }, [place]);
  useEffect(() => {
    const el = list.current; if (!el || typeof ResizeObserver !== "function") return;
    const ro = new ResizeObserver(() => place(true)); ro.observe(el);
    document.fonts?.ready.then(() => place(true));
    return () => ro.disconnect();
  }, [place]);

  const onKey = (e: KeyboardEvent) => {
    const i = items.findIndex((it) => it.value === value), n = items.length;
    const j = ({ ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 } as Record<string, number>)[e.key];
    if (j === undefined) return;
    e.preventDefault(); onChange(items[j].value); itemRefs.current.get(items[j].value)?.focus();
  };

  return (
    <div ref={list} className={cx("kl-tabs", block && "is-block", size === "sm" && "is-sm")} role={segmented ? "radiogroup" : "tablist"} aria-label={ariaLabel} onKeyDown={onKey}>
      <span ref={ind} className="kl-tabs-ind" aria-hidden="true" />
      {items.map((it) => {
        const on = it.value === value;
        return (
          <button
            key={it.value}
            ref={(n) => { if (n) itemRefs.current.set(it.value, n); else itemRefs.current.delete(it.value); }}
            type="button" className="kl-tab" tabIndex={on ? 0 : -1}
            {...(segmented ? { role: "radio", "aria-checked": on } : { role: "tab", "aria-selected": on, "aria-controls": it.panelId })}
            onClick={() => onChange(it.value)}
          >{it.icon}{it.label}</button>
        );
      })}
    </div>
  );
}
/** Tabs switch between views (give each item a panelId and render role="tabpanel" with that id). */
export function Tabs<V extends string>(props: { items: SlideItem<V>[]; value: V; onChange: (v: V) => void; block?: boolean; size?: "sm" | "md"; "aria-label"?: string }) {
  return <SlideGroup {...props} ariaLabel={props["aria-label"]} />;
}
/** Segmented control: pick one mode of the same view (list / grid). */
export function SegmentedControl<V extends string>(props: { items: SlideItem<V>[]; value: V; onChange: (v: V) => void; block?: boolean; size?: "sm" | "md"; "aria-label"?: string }) {
  return <SlideGroup {...props} segmented ariaLabel={props["aria-label"]} />;
}

/* ===================================================== progress & co */

export function Progress({ value, label, showValue = true, tone = "acc" }: { value: number; label?: ReactNode; showValue?: boolean; tone?: "acc" | "pri" }) {
  const v = Math.max(0, Math.min(1, value));
  const [bar] = useSpringVar<HTMLDivElement>("--kl-v", v, { stiffness: 160, damping: 15, stretchVar: null });
  return (
    <div>
      {(label || showValue) && <div className="kl-progress-head"><span>{label}</span>{showValue && <span>{Math.round(v * 100)}%</span>}</div>}
      <div ref={bar} className={cx("kl-progress", tone === "pri" && "is-pri")} role="progressbar"
        aria-label={typeof label === "string" ? label : undefined} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}><i /></div>
    </div>
  );
}
export function Spinner({ label = "Yükleniyor", size = "md" }: { label?: string; size?: "md" | "lg" }) {
  return <span className={cx("kl-spinner", size === "lg" && "is-lg")} role="status" aria-label={label} />;
}
export function Skeleton({ width = "100%", height = 14, round }: { width?: number | string; height?: number | string; round?: boolean }) {
  return <span className={cx("kl-skeleton", round && "is-round")} style={{ width, height }} aria-hidden="true" />;
}

/* ============================================================== table */

export type Column<T> = { key: string; header: ReactNode; render: (row: T) => ReactNode; align?: "left" | "right"; dim?: boolean };
export function Table<T>({ columns, rows, rowKey, caption }: { columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; caption?: string }) {
  return (
    <div className="kl-table-wrap">
      <table className="kl-table">
        {caption && <caption className="kl-sr">{caption}</caption>}
        <thead><tr>{columns.map((c) => <th key={c.key} className={cx(c.align === "right" && "is-num")}>{c.header}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)}>{columns.map((c) => <td key={c.key} className={cx(c.align === "right" && "is-num", c.dim && "is-dim")}>{c.render(r)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ============================================================== alert */

const ICON: Record<ToastTone, string> = {
  info: "M12 8v.01M12 11.5V17", ok: CHECK, bad: "M7 7l10 10M17 7 7 17", warn: "M12 6.5v6.5M12 17v.01",
};
export function Alert({ tone = "info", title, children, action, onClose, closeLabel = "Kapat" }: {
  tone?: ToastTone; title: ReactNode; children?: ReactNode; action?: ReactNode; onClose?: () => void; closeLabel?: string;
}) {
  return (
    <div className={cx("kl-alert", tone !== "info" && `is-${tone}`)} role={tone === "bad" ? "alert" : "status"}>
      <span className="kl-alert-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[tone]} /></svg></span>
      <div className="kl-alert-body">
        <p className="kl-alert-title">{title}</p>
        {children && <p className="kl-alert-text">{children}</p>}
        {action && <div className="kl-alert-actions">{action}</div>}
      </div>
      {onClose && <Button variant="ghost" size="sm" icon aria-label={closeLabel} onClick={onClose}><Svg className="kl-ico" d={X} /></Button>}
    </div>
  );
}

/* ========================================================= navigation */

type NavItem<V> = { value: V; label: ReactNode; href?: string };
/** Web top bar. Links hide under 640px; use TabBar for mobile. */
export function Navbar<V extends string>({ brand, links = [], active, onNavigate, actions, "aria-label": ariaLabel = "Ana menü" }: {
  brand: ReactNode; links?: NavItem<V>[]; active?: V; onNavigate?: (v: V) => void; actions?: ReactNode; "aria-label"?: string;
}) {
  return (
    <nav className="kl-nav" aria-label={ariaLabel}>
      <span className="kl-nav-brand">{brand}</span>
      <div className="kl-nav-links">
        {links.map((l) => (
          <a key={l.value} className="kl-nav-link" href={l.href ?? "#"} aria-current={l.value === active ? "page" : undefined}
            onClick={(e) => { if (onNavigate) { if (!l.href) e.preventDefault(); onNavigate(l.value); } }}>{l.label}</a>
        ))}
      </div>
      {actions && <div className="kl-nav-actions">{actions}</div>}
    </nav>
  );
}

export type SidebarEntry<V> = { section: ReactNode } | { value: V; label: ReactNode; icon?: ReactNode; badge?: ReactNode };
/** Desktop navigation; put it in .kl-shell-side. */
export function Sidebar<V extends string>({ brand, items, active, onSelect, "aria-label": ariaLabel = "Gezinme" }: {
  brand?: ReactNode; items: SidebarEntry<V>[]; active?: V; onSelect?: (v: V) => void; "aria-label"?: string;
}) {
  return (
    <nav className="kl-side" aria-label={ariaLabel}>
      {brand && <span className="kl-side-brand">{brand}</span>}
      {items.map((it, i) => "section" in it
        ? <div key={i} className="kl-side-section">{it.section}</div>
        : (
          <button key={it.value} type="button" className="kl-side-item" aria-current={it.value === active ? "page" : undefined} onClick={() => onSelect?.(it.value)}>
            {it.icon}<span>{it.label}</span>{it.badge}
          </button>
        ))}
    </nav>
  );
}

function TabBarItem<V extends string>({ item, on, onSelect }: { item: { value: V; label: ReactNode; icon: ReactNode }; on: boolean; onSelect: (v: V) => void }) {
  const pill = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (on) pop(pill.current, { amount: 0.22 }); }, [on]);
  return (
    <button type="button" className="kl-tabbar-item" aria-current={on ? "page" : undefined} onClick={() => onSelect(item.value)}>
      <span ref={pill} className="kl-tabbar-pill">{item.icon}</span>{item.label}
    </button>
  );
}
/** Mobile bottom navigation (hidden above 760px unless `static`). */
export function TabBar<V extends string>({ items, value, onChange, static: isStatic, "aria-label": ariaLabel = "Alt menü" }: {
  items: { value: V; label: ReactNode; icon: ReactNode }[]; value: V; onChange: (v: V) => void; static?: boolean; "aria-label"?: string;
}) {
  return (
    <nav className={cx("kl-tabbar", isStatic && "is-static")} aria-label={ariaLabel}>
      {items.map((it) => <TabBarItem key={it.value} item={it} on={it.value === value} onSelect={onChange} />)}
    </nav>
  );
}

/* ============================================================ tooltip */

export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <span className="kl-tip-wrap" aria-describedby={id}>
      {children}
      <span className="kl-tip" role="tooltip" id={id}>{content}</span>
    </span>
  );
}

/* ============================================================== modal */

export function Modal({ open, onClose, title, children, actions }: { open: boolean; onClose: () => void; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref} className="kl-modal" aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose();
      }}
    >
      <h2 className="kl-modal-title" id={titleId}>{title}</h2>
      {children}
      {actions && <div className="kl-modal-actions">{actions}</div>}
    </dialog>
  );
}

/* ============================================================== toast */

type ToastItem = { id: number; message: ReactNode; tone: ToastTone; leaving?: boolean };
const ToastCtx = createContext<((message: ReactNode, opts?: { tone?: ToastTone; timeout?: number }) => void) | null>(null);

export function ToastProvider({ children, closeLabel = "Kapat" }: { children: ReactNode; closeLabel?: string }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => {
    setItems((xs) => xs.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setItems((xs) => xs.filter((t) => t.id !== id)), 220);
  }, []);
  const show = useCallback((message: ReactNode, { tone = "info", timeout = 3800 }: { tone?: ToastTone; timeout?: number } = {}) => {
    const id = ++seq.current;
    setItems((xs) => [...xs, { id, message, tone }]);
    if (timeout) setTimeout(() => dismiss(id), timeout);
  }, [dismiss]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="kl-toaster" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cx("kl-toast", t.tone !== "info" && `is-${t.tone}`, t.leaving && "is-leaving")}>
            <span className="kl-toast-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[t.tone]} /></svg></span>
            <span className="kl-toast-msg">{t.message}</span>
            <button className="kl-toast-x" type="button" aria-label={closeLabel} onClick={() => dismiss(t.id)}>✕</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export function useToast() {
  const show = useContext(ToastCtx);
  if (!show) throw new Error("useToast needs <ToastProvider> above it");
  return useMemo(() => ({ show }), [show]);
}

/* ======================================================= disclosure */

/** One collapsible row (native <details>). Uncontrolled with defaultOpen, or controlled with open + onOpenChange. */
export function Disclosure({ title, description, children, open, defaultOpen, onOpenChange, solo }: {
  title: ReactNode; description?: ReactNode; children: ReactNode; open?: boolean; defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void; solo?: boolean;
}) {
  const [inner, setInner] = useState(!!defaultOpen);
  const isOpen = open ?? inner;
  const [ref] = useSpringVar<HTMLDetailsElement>("--kl-o", isOpen ? 1 : 0, { stiffness: 420, damping: 18, stretchVar: null });
  return (
    <details ref={ref} className={cx("kl-disclosure", solo && "is-solo")} open={isOpen}
      onToggle={(e) => { const o = e.currentTarget.open; if (o !== isOpen) { setInner(o); onOpenChange?.(o); } }}>
      <summary>
        <span className="kl-disclosure-title">{title}{description && <small>{description}</small>}</span>
        <span className="kl-disclosure-chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></span>
      </summary>
      <div className="kl-disclosure-body">{children}</div>
    </details>
  );
}
/** FAQ-style stack of Disclosures in one outline. `single` keeps at most one open. */
export function Accordion({ items, single, defaultOpen = [] }: {
  items: { value: string; title: ReactNode; description?: ReactNode; content: ReactNode }[]; single?: boolean; defaultOpen?: string[];
}) {
  const [open, setOpen] = useState<string[]>(defaultOpen);
  return (
    <div className="kl-accordion">
      {items.map((it) => (
        <Disclosure key={it.value} title={it.title} description={it.description} open={open.includes(it.value)}
          onOpenChange={(o) => setOpen((xs) => (o ? (single ? [it.value] : [...xs, it.value]) : xs.filter((x) => x !== it.value)))}>
          {it.content}
        </Disclosure>
      ))}
    </div>
  );
}

/* ====================================================== breadcrumbs */

export function Breadcrumbs({ items, "aria-label": ariaLabel = "Konum" }: {
  items: { label: ReactNode; href?: string; onClick?: () => void }[]; "aria-label"?: string;
}) {
  return (
    <nav className="kl-crumbs" aria-label={ariaLabel}>
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            {i === items.length - 1
              ? <span aria-current="page">{it.label}</span>
              : <a href={it.href ?? "#"} onClick={(e) => { if (it.onClick) { if (!it.href) e.preventDefault(); it.onClick(); } }}>{it.label}</a>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ======================================================= pagination */

function pageRange(page: number, count: number, siblings: number): (number | "gap")[] {
  const out: (number | "gap")[] = [];
  const lo = Math.max(2, page - siblings), hi = Math.min(count - 1, page + siblings);
  out.push(1);
  if (lo > 2) out.push(lo === 3 ? 2 : "gap");
  for (let p = lo; p <= hi; p++) out.push(p);
  if (hi < count - 1) out.push(hi === count - 2 ? count - 1 : "gap");
  if (count > 1) out.push(count);
  return out;
}
const PageBtn = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function PageBtn({ className, ...rest }, ref) {
  const sq = useSquash<HTMLButtonElement>({ low: 0.82, wide: 0.35, disabled: rest.disabled });
  const merged = useMergedRef(ref, sq);
  return <button ref={merged} type="button" className={cx("kl-page-btn", className)} {...rest} />;
});
/** Pages are 1-based. `info` shows text such as "41–60 / 312" on the right. */
export function Pagination({ page, count, onChange, siblings = 1, info, prevLabel = "Önceki sayfa", nextLabel = "Sonraki sayfa", "aria-label": ariaLabel = "Sayfalar" }: {
  page: number; count: number; onChange: (page: number) => void; siblings?: number; info?: ReactNode;
  prevLabel?: string; nextLabel?: string; "aria-label"?: string;
}) {
  return (
    <nav className="kl-pager" aria-label={ariaLabel}>
      <PageBtn aria-label={prevLabel} disabled={page <= 1} onClick={() => onChange(page - 1)}><Svg d="m15 6-6 6 6 6" /></PageBtn>
      {pageRange(page, count, siblings).map((p, i) => p === "gap"
        ? <span key={`g${i}`} className="kl-page-gap" aria-hidden="true">…</span>
        : <PageBtn key={p} aria-current={p === page ? "page" : undefined} onClick={() => p !== page && onChange(p)}>{p}</PageBtn>)}
      <PageBtn aria-label={nextLabel} disabled={page >= count} onClick={() => onChange(page + 1)}><Svg d="m9 6 6 6-6 6" /></PageBtn>
      {info && <span className="kl-pager-info">{info}</span>}
    </nav>
  );
}

/* ============================================================ steps */

function StepItem({ label, description, state }: { label: ReactNode; description?: ReactNode; state: "done" | "current" | "todo" }) {
  const dot = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (state === "current") pop(dot.current, { amount: 0.25 }); }, [state]);
  return (
    <li className={cx("kl-step", state === "done" && "is-done")} aria-current={state === "current" ? "step" : undefined}>
      <span ref={dot} className="kl-step-dot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={CHECK} /></svg></span>
      <span className="kl-step-label">{label}{description && <small>{description}</small>}</span>
    </li>
  );
}
/** Wizard progress. `current` is 0-based; steps before it show a tick. */
export function Steps({ steps, current, vertical, "aria-label": ariaLabel = "Adımlar" }: {
  steps: { label: ReactNode; description?: ReactNode }[]; current: number; vertical?: boolean; "aria-label"?: string;
}) {
  return (
    <ol className={cx("kl-steps", vertical && "is-vertical")} aria-label={ariaLabel}>
      {steps.map((s, i) => <StepItem key={i} label={s.label} description={s.description} state={i < current ? "done" : i === current ? "current" : "todo"} />)}
    </ol>
  );
}

/* ===================================================== number field */

/**
 * Number with − / + buttons (hold to repeat). The number nudges up or down on one shared spring,
 * the pressed button fills violet and its icon squashes; at a limit it bounces back and the repeat stops.
 */
export function NumberField({ value, onChange, min = -Infinity, max = Infinity, step = 1, id, disabled, decLabel = "Azalt", incLabel = "Artır", "aria-label": ariaLabel }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; id?: string; disabled?: boolean;
  decLabel?: string; incLabel?: string; "aria-label"?: string;
}) {
  const [input, nudgeVar] = useSpringVar<HTMLInputElement>("--kl-n", 0, { stiffness: 600, damping: 22, stretchVar: null });
  const [held, setHeld] = useState<0 | 1 | -1>(0);
  const latest = useRef(value); latest.current = value;
  const timers = useRef<{ hold?: ReturnType<typeof setTimeout>; rep?: ReturnType<typeof setInterval> }>({});
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const nudge = (v: number) => { const sv = nudgeVar.current; if (!sv || reducedMotion()) return; sv.spring.v = v; sv.set(0); };
  /** returns false when the value could not move (at a limit) */
  const bump = (dir: 1 | -1, repeating: boolean) => {
    const next = clamp(+(latest.current + dir * step).toFixed(10));
    if (next === latest.current) { nudge(-dir * 18); return false; }
    latest.current = next; onChange(next); nudge(dir * (repeating ? 26 : 40));
    return true;
  };
  const stopRef = useRef(() => {});
  stopRef.current = () => {
    clearTimeout(timers.current.hold); clearInterval(timers.current.rep);
    setHeld(0);
    removeEventListener("pointerup", onWindowUp); removeEventListener("pointercancel", onWindowUp); removeEventListener("blur", onWindowUp);
  };
  // stable listener so add/removeEventListener match; release is caught on the window because
  // the button can turn disabled under the finger at a limit
  const onWindowUp = useCallback(() => stopRef.current(), []);
  useEffect(() => () => stopRef.current(), []);
  const btn = (dir: 1 | -1) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 || e.currentTarget.disabled) return;
      e.preventDefault(); stopRef.current(); setHeld(dir);
      addEventListener("pointerup", onWindowUp); addEventListener("pointercancel", onWindowUp); addEventListener("blur", onWindowUp);
      if (!bump(dir, false)) { stopRef.current(); return; }
      timers.current.hold = setTimeout(() => { timers.current.rep = setInterval(() => { if (!bump(dir, true)) stopRef.current(); }, 70); }, 420);
    },
    onPointerLeave: () => stopRef.current(),
    onClick: (e: ReactMouseEvent) => { if (e.detail === 0) bump(dir, false); }, // keyboard "click"
  });
  return (
    <div className="kl-number">
      <button type="button" className={cx("kl-number-btn", held === -1 && "is-held")} aria-label={decLabel} disabled={disabled || value <= min} {...btn(-1)}><Svg d="M6 12h12" /></button>
      <input ref={input} id={id} type="number" inputMode="decimal" value={value} min={Number.isFinite(min) ? min : undefined} max={Number.isFinite(max) ? max : undefined}
        step={step} disabled={disabled} aria-label={ariaLabel}
        onChange={(e) => { if (e.target.value !== "") onChange(clamp(+e.target.value)); }} />
      <button type="button" className={cx("kl-number-btn", held === 1 && "is-held")} aria-label={incLabel} disabled={disabled || value >= max} {...btn(1)}><Svg d="M12 6v12M6 12h12" /></button>
    </div>
  );
}

/* ============================================================== tags */

export function Tag({ children, onRemove, removeLabel = "kaldır" }: { children: ReactNode; onRemove?: () => void; removeLabel?: string }) {
  return (
    <span className="kl-tag">
      <span>{children}</span>
      {onRemove && <button type="button" className="kl-tag-x" aria-label={`${typeof children === "string" ? children + " " : ""}${removeLabel}`} onClick={onRemove}><Svg d={X} /></button>}
    </span>
  );
}
/** Free-text tags: Enter or comma adds, Backspace on empty removes the last, duplicates are ignored. */
export function TagInput({ value, onChange, placeholder = "Etiket ekle…", id, "aria-label": ariaLabel, removeLabel = "kaldır" }: {
  value: string[]; onChange: (tags: string[]) => void; placeholder?: string; id?: string; "aria-label"?: string; removeLabel?: string;
}) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const prevLen = useRef(value.length);
  useEffect(() => {
    if (value.length > prevLen.current) pop(wrap.current?.querySelectorAll<HTMLElement>(".kl-tag")[value.length - 1] ?? null, { amount: 0.3 });
    prevLen.current = value.length;
  }, [value]);
  const add = () => {
    const t = text.trim().replace(/,$/, "").trim();
    setText("");
    if (!t || value.some((v) => v.toLocaleLowerCase() === t.toLocaleLowerCase())) return;
    onChange([...value, t]);
  };
  return (
    <div ref={wrap} className="kl-tag-input" onClick={(e) => { if (e.target === e.currentTarget) input.current?.focus(); }}>
      {value.map((t) => <Tag key={t} removeLabel={removeLabel} onRemove={() => { onChange(value.filter((v) => v !== t)); input.current?.focus(); }}>{t}</Tag>)}
      <input ref={input} id={id} value={text} placeholder={value.length ? undefined : placeholder} aria-label={ariaLabel}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === ",") && text.trim()) { e.preventDefault(); add(); }
          else if (e.key === "Backspace" && !text && value.length) { e.preventDefault(); onChange(value.slice(0, -1)); }
        }} />
    </div>
  );
}

/* ============================================================ drawer */

function closeOnBackdrop(e: ReactMouseEvent<HTMLDialogElement>, close: () => void) {
  if (e.target !== e.currentTarget) return;
  const r = e.currentTarget.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
}

/** Side sheet for details and secondary forms (native <dialog>; Esc and backdrop close it). */
export function Drawer({ open, onClose, title, children, footer, side = "end", closeLabel = "Kapat" }: {
  open: boolean; onClose: () => void; title: ReactNode; children?: ReactNode; footer?: ReactNode; side?: "start" | "end"; closeLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={cx("kl-drawer", side === "start" && "is-start")} aria-labelledby={titleId} onClose={onClose}
      onClick={(e) => closeOnBackdrop(e, onClose)}>
      <div className="kl-drawer-head">
        <h2 className="kl-drawer-title" id={titleId}>{title}</h2>
        <Button variant="ghost" size="sm" icon aria-label={closeLabel} onClick={onClose}><Svg className="kl-ico" d={X} /></Button>
      </div>
      <div className="kl-drawer-body">{children}</div>
      {footer && <div className="kl-drawer-foot">{footer}</div>}
    </dialog>
  );
}

/* =================================================== command palette */

export type CommandItem = { id: string; label: string; group?: string; icon?: ReactNode; shortcut?: string; keywords?: string; onSelect: () => void };
const fold = (s: string) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
/** Ctrl/Cmd+K launcher. Filters by label + keywords (accent-insensitive), arrows move, Enter runs. */
export function CommandPalette({ open, onOpenChange, items, hotkey = "k", placeholder = "Komut ya da sayfa ara…", emptyText = "Sonuç yok.", footer = true }: {
  open: boolean; onOpenChange: (open: boolean) => void; items: CommandItem[]; hotkey?: string | null;
  placeholder?: string; emptyText?: ReactNode; footer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const shown = useMemo(() => { const f = fold(q.trim()); return f ? items.filter((it) => fold(`${it.label} ${it.keywords ?? ""}`).includes(f)) : items; }, [q, items]);
  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { setQ(""); setActive(0); d.showModal(); requestAnimationFrame(() => input.current?.focus()); }
    if (!open && d.open) d.close();
  }, [open]);
  const toggle = useRef(() => onOpenChange(!open)); toggle.current = () => onOpenChange(!open);
  useEffect(() => {
    if (!hotkey) return;
    const on = (e: globalThis.KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === hotkey) { e.preventDefault(); toggle.current(); } };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [hotkey]);
  useEffect(() => { ref.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active]);
  const run = (it?: CommandItem) => { if (!it) return; onOpenChange(false); it.onSelect(); };
  let lastGroup: string | undefined;
  return (
    <dialog ref={ref} className="kl-cmd" aria-label={placeholder} onClose={() => onOpenChange(false)} onClick={(e) => closeOnBackdrop(e, () => onOpenChange(false))}>
      <div className="kl-cmd-search">
        <Svg className="kl-ico" d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" />
        <input ref={input} className="kl-cmd-input" value={q} placeholder={placeholder} role="combobox" aria-expanded="true" aria-controls={listId}
          aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined} autoComplete="off"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            const n = shown.length; if (!n) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % n); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + n) % n); }
            else if (e.key === "Enter") { e.preventDefault(); run(shown[active]); }
          }} />
      </div>
      <div className="kl-cmd-list" id={listId} role="listbox">
        {shown.map((it, i) => {
          const head = it.group && it.group !== lastGroup ? <div className="kl-cmd-group" role="presentation">{it.group}</div> : null;
          lastGroup = it.group;
          return (
            <Fragment key={it.id}>
              {head}
              <button type="button" id={`${listId}-${i}`} data-index={i} role="option" tabIndex={-1} aria-selected={i === active}
                className="kl-cmd-item" data-active={i === active || undefined}
                onPointerMove={() => i !== active && setActive(i)} onClick={() => run(it)}>
                {it.icon}{it.label}{it.shortcut && <kbd>{it.shortcut}</kbd>}
              </button>
            </Fragment>
          );
        })}
        {!shown.length && <div className="kl-cmd-empty">{emptyText}</div>}
      </div>
      {footer && (
        <div className="kl-cmd-foot" aria-hidden="true">
          <span><kbd className="kl-kbd">↑</kbd><kbd className="kl-kbd">↓</kbd>gez</span>
          <span><kbd className="kl-kbd">Enter</kbd>çalıştır</span>
          <span><kbd className="kl-kbd">Esc</kbd>kapat</span>
        </div>
      )}
    </dialog>
  );
}

/* ============================================================== stat */

/** KPI tile. `loud` fills it violet (one per row at most). */
export function Stat({ label, value, unit, delta, trend, note, icon, loud }: {
  label: ReactNode; value: ReactNode; unit?: ReactNode; delta?: ReactNode; trend?: "up" | "down"; note?: ReactNode; icon?: ReactNode; loud?: boolean;
}) {
  const v = useRef<HTMLParagraphElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } pop(v.current, { amount: 0.14 }); }, [value]);
  return (
    <div className={cx("kl-stat", loud && "is-loud")}>
      <div className="kl-stat-head"><span className="kl-stat-label">{label}</span>{icon && <span className="kl-stat-ic">{icon}</span>}</div>
      <p ref={v} className="kl-stat-value">{value}{unit && <small>{unit}</small>}</p>
      {(delta || note) && (
        <span className={cx("kl-stat-delta", trend === "up" && "is-up", trend === "down" && "is-down")}>
          {trend && <Svg d={trend === "up" ? "M7 17 17 7M9 7h8v8" : "M7 7l10 10M17 9v8H9"} />}{delta}{note && <span>{note}</span>}
        </span>
      )}
    </div>
  );
}

/* ========================================================== timeline */

export type TimelineItem = { key: string; title: ReactNode; time?: ReactNode; icon?: ReactNode; tone?: "pri" | "ok" | "bad" | "warn"; avatar?: string; children?: ReactNode };
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="kl-timeline">
      {items.map((it) => (
        <li key={it.key} className="kl-tl-item">
          {it.avatar
            ? <span className="kl-tl-dot kl-avatar" aria-hidden="true">{it.avatar.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toLocaleUpperCase()}</span>
            : <span className={cx("kl-tl-dot", it.tone && `is-${it.tone}`)} aria-hidden="true">{it.icon}</span>}
          <div className="kl-tl-body">
            <p className="kl-tl-title">{it.title}</p>
            {it.time && <span className="kl-tl-time">{it.time}</span>}
            {it.children && <div className="kl-tl-card">{it.children}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ========================================================== dropzone */

const sizeText = (n: number) => (n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1).replace(".", ",") + " MB");
/** File picker you can also drop onto. Shows the chosen files as tags. */
export function Dropzone({ onFiles, accept, multiple, disabled, title = <>Dosyaları buraya bırak ya da <u>seç</u></>, hint, icon }: {
  onFiles: (files: File[]) => void; accept?: string; multiple?: boolean; disabled?: boolean; title?: ReactNode; hint?: ReactNode; icon?: ReactNode;
}) {
  const [over, setOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const depth = useRef(0);
  const iconRef = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLLabelElement>(null);
  const take = (list: FileList | null) => {
    if (!list) return;
    const arr = [...list].slice(0, multiple ? undefined : 1);
    setFiles(arr); onFiles(arr);
  };
  return (
    <label ref={label} className={cx("kl-drop", over && "is-over")}
      onDragEnter={(e) => { if (disabled || !e.dataTransfer.types.includes("Files")) return; e.preventDefault(); if (depth.current++ === 0) { setOver(true); pop(iconRef.current, { amount: 0.2 }); } }}
      onDragOver={(e) => { if (over) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } }}
      onDragLeave={() => { if (--depth.current <= 0) { depth.current = 0; setOver(false); } }}
      onDrop={(e) => { if (!over) return; e.preventDefault(); depth.current = 0; setOver(false); take(e.dataTransfer.files); pop(label.current, { amount: 0.06, wide: 0.2 }); }}>
      <input type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => take(e.target.files)} />
      <span ref={iconRef} className="kl-drop-icon">{icon ?? <Svg className="kl-ico" d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />}</span>
      <span className="kl-drop-title">{title}</span>
      {hint && <span className="kl-drop-hint">{hint}</span>}
      <span className="kl-tags kl-drop-files">{files.map((f) => <span key={f.name + f.size} className="kl-tag">{f.name} · {sizeText(f.size)}</span>)}</span>
    </label>
  );
}

/* ========================================================= code block */

export function CodeBlock({ code, title, copyLabel = "Kopyala", doneLabel = "Kopyalandı" }: { code: string; title?: ReactNode; copyLabel?: string; doneLabel?: string }) {
  const [done, setDone] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 1400); return () => clearTimeout(t); }, [done]);
  return (
    <div className="kl-codeblock">
      <div className="kl-codeblock-head">
        <span className="kl-codeblock-name">{title}</span>
        <Button ref={btn} variant="ghost" size="sm" icon aria-label={done ? doneLabel : copyLabel}
          onClick={async () => { try { await navigator.clipboard.writeText(code); setDone(true); pop(btn.current, { amount: 0.25 }); } catch { /* clipboard blocked */ } }}>
          {done ? <Svg className="kl-ico" d={CHECK} /> : <Svg className="kl-ico" d="M8 8h12v12H8zM16 8V4H4v12h4" />}
        </Button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}
