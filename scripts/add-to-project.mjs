#!/usr/bin/env node
// Adds NS Design to a project.
//   node add-to-project.mjs <project-dir>            React (Vite or Tauri + React): copies to src/ui
//   node add-to-project.mjs <project-dir> --plain    plain HTML: copies tokens.css, ui.css, spring.js to ns-design/
//   ... --plain --template=dashboard|landing|gallery also writes that demo page as <name>.html, wired to ns-design/
// Re-running updates the copied files (the system lives in the skill, not in the project).
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const skill = resolve(here, "..");
const args = process.argv.slice(2);
const target = args.find((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--template"));
const plain = args.includes("--plain");
const tplArg = args.find((x) => x.startsWith("--template"));
const template = tplArg ? (tplArg.split("=")[1] || args[args.indexOf(tplArg) + 1]) : null;
if (!target) { console.error("usage: node add-to-project.mjs <project-dir> [--plain]"); process.exit(2); }
const root = resolve(target);
if (!existsSync(root)) { console.error(`no such folder: ${root}`); process.exit(2); }

const src = join(skill, "assets", "ui");
const files = plain ? ["tokens.css", "ui.css", "spring.js"] : readdirSync(src);
const dest = join(root, plain ? "ns-design" : join("src", "ui"));
mkdirSync(dest, { recursive: true });
for (const f of files) copyFileSync(join(src, f), join(dest, f));
console.log(`copied ${files.length} files to ${relative(process.cwd(), dest) || "."}`);

if (plain && template) {
  const TEMPLATES = ["dashboard", "landing", "gallery"];
  if (!TEMPLATES.includes(template)) { console.error(`unknown template "${template}"; use one of: ${TEMPLATES.join(", ")}`); process.exit(2); }
  const out = join(root, `${template}.html`);
  if (existsSync(out)) { console.error(`${relative(process.cwd(), out)} already exists; not overwriting it`); process.exit(2); }
  const html = readFileSync(join(skill, "assets", "demo", `${template}.html`), "utf8").replaceAll("../ui/", "ns-design/");
  writeFileSync(out, html);
  console.log(`wrote ${relative(process.cwd(), out)} from the ${template} template; change the content, keep the structure`);
}

if (plain) {
  console.log(`
Add to each page's <head>:
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=Nunito:ital,wght@1,800;1,900&display=swap">
  <link rel="stylesheet" href="ns-design/tokens.css">
  <link rel="stylesheet" href="ns-design/ui.css">
and before </body>:
  <script type="module">import { bind } from "./ns-design/spring.js"; bind();</script>
Pages must be served over http (not file://) for the module import.`);
  process.exit(0);
}

// React: checker + npm script
mkdirSync(join(root, "scripts"), { recursive: true });
copyFileSync(join(skill, "scripts", "check-ui.mjs"), join(root, "scripts", "check-ui.mjs"));
const pkgPath = join(root, "package.json");
if (existsSync(pkgPath)) {
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.scripts ??= {};
  if (!pkg.scripts["check:ui"]) {
    pkg.scripts["check:ui"] = "node scripts/check-ui.mjs src";
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
    console.log('added "check:ui" to package.json');
  }
}
const isTauri = existsSync(join(root, "src-tauri"));
console.log(`
Next:
  npm i @fontsource-variable/inter @fontsource/nunito
Then at the top of src/main.tsx (fonts are bundled, so it works offline${isTauri ? " in the Tauri window" : ""}):
  import "@fontsource-variable/inter";
  import "@fontsource/nunito/800-italic.css";
  import "@fontsource/nunito/900-italic.css";
  import "./ui";
Remove the template's own CSS imports (index.css / App.css / styles.css).`);
