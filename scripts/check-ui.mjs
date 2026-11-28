#!/usr/bin/env node
// NS Design rule check. Scans app code (not the ui folder itself) for things that
// break the look.
//   node check-ui.mjs [src-dir]      exit 1 on errors
// Silence one line with a trailing comment containing: kl-allow
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "src");
const EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".html"]);
const SKIP_DIRS = new Set(["node_modules", "dist", "target", "src-tauri", "ui", "ns-design"]);

const RULES = [
  { level: "error", id: "raw-color", css: true, re: /:[^;{]*#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/,
    msg: "Raw colour. Use a token: var(--kl-*)." },
  { level: "error", id: "raw-color", code: true, re: /["'`]#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})["'`]/,
    msg: "Raw colour. Use a token: var(--kl-*)." },
  { level: "error", id: "raw-color-fn", re: /\b(?:rgba?|hsla?|oklch|oklab)\(/,
    msg: "Raw colour function. Use a token: var(--kl-*)." },
  { level: "error", id: "font-family", re: /font-family\s*:(?!\s*var\(--kl-font-)|fontFamily\s*:(?!\s*["'`]var\(--kl-font-)/,
    msg: "Custom font. Use --kl-font-sans, --kl-font-display (via .kl-title etc.) or --kl-font-mono." },
  { level: "error", id: "gradient", re: /(?:linear|radial|conic)-gradient\(/,
    msg: "Gradients are not part of the look: flat tone + outline." },
  { level: "error", id: "blur", re: /\bblur\(|(?:box-shadow|boxShadow)\s*:\s*["'`]?(?:inset\s+)?-?\d*\.?\d+(?:px)?\s+-?\d*\.?\d+(?:px)?\s+\d*\.?[1-9]\d*px/,
    msg: "Blurred shadow or blur filter. Shadows are solid offsets: var(--kl-sh), --kl-sh-sm, --kl-sh-ink." },
  { level: "error", id: "foreign-ui-lib",
    re: /from\s+["'](?:@mui\/|antd|@chakra-ui\/|react-bootstrap|bootstrap|@mantine\/|primereact|@radix-ui\/themes|@nextui-org\/|daisyui)/,
    msg: "Other UI kits are not allowed. Use NS Design components." },
  { level: "error", id: "motion-lib", re: /from\s+["'](?:framer-motion|motion\/react|@react-spring\/|react-spring|gsap|animejs)/,
    msg: "Motion comes from NS Design's springs: useSquash, useSpringVar, pop." },
  { level: "error", id: "tailwind", re: /@tailwind\b|@import\s+["']tailwindcss/,
    msg: "Tailwind is not part of NS Design. Use kl-* classes and tokens." },
  { level: "warn", id: "opacity-anim", re: /@keyframes[^{]*\{[^}]*opacity|transition\s*:[^;]*opacity/,
    msg: "Things leave by shrinking, not fading. Animate scale instead of opacity." },
  { level: "warn", id: "raw-px", css: true, re: /:\s*[^;{]*\b(?!0px)\d+px\b/,
    msg: "Raw px in CSS. Prefer --kl-space-*, --kl-r*, --kl-text-* tokens." },
  { level: "warn", id: "inline-color-style", re: /style=\{\{[^}]*\b(?:color|background|backgroundColor|borderColor)\s*:/,
    msg: "Inline colour style. Prefer a class using tokens." },
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p, out); }
    else if (EXT.has(extname(name))) out.push(p);
  }
  return out;
}

let errors = 0, warns = 0;
for (const file of walk(root)) {
  const isCss = extname(file) === ".css";
  readFileSync(file, "utf8").split(/\r?\n/).forEach((line, i) => {
    if (line.includes("kl-allow")) return;
    for (const r of RULES) {
      if (r.css && !isCss) continue;
      if (r.code && isCss) continue;
      if (!r.re.test(line)) continue;
      const tag = r.level === "error" ? "error" : "warn ";
      console.log(`${tag} ${relative(process.cwd(), file)}:${i + 1}  [${r.id}] ${r.msg}`);
      r.level === "error" ? errors++ : warns++;
    }
  });
}
console.log(`\nns-design check: ${errors} error(s), ${warns} warning(s)`);
process.exit(errors ? 1 : 0);
