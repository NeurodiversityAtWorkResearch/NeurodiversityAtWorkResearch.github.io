// Puts the CURRENT edition's footer on every page of every archived edition, so the whole site shares one footer.
//
// Source of truth: src/_includes/footer.njk (markup), src/assets/css/footer.css (style), content/series.yml + content/edition.yml (text).
// The footer is rendered by a normal Eleventy build, then copied into each archived page inside a shadow-DOM wrapper, so the
// archived page's own CSS cannot change how it looks and it looks exactly like the footer on the current edition.
// Safe to re-run: a page that already has the footer is rewritten in place, never duplicated.
//
// Usage: npm run footer              update every archived page
//        npm run footer -- --check   only report pages whose footer is out of date (exit code 1 if any)
//        node scripts/apply-footer.mjs archive/2027   one edition only
// freeze.mjs and new-edition.mjs run this automatically. Run it yourself after editing footer.njk, footer.css or the footer text.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT, load } from "./lib.mjs";

const START = "<!-- nwrc-footer:start -->";
const END = "<!-- nwrc-footer:end -->";

// Render the current edition with Eleventy (into a temporary folder) and cut out its <footer>.
export function renderFooter() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "nwrc-footer-"));
  try {
    execFileSync("npx", ["eleventy", `--output=${out}`], { cwd: ROOT, stdio: "pipe" });
    const home = fs.readFileSync(path.join(out, "index.html"), "utf8");
    const m = /<footer class="site-footer">[\s\S]*?<\/footer>/.exec(home);
    if (!m) throw new Error("Could not find the footer in the built home page.");
    const css = fs.readFileSync(path.join(ROOT, "src/assets/css/footer.css"), "utf8");
    const edition = load(path.join(ROOT, "content/edition.yml"));
    const accent = edition.accent_color || "#4c2e85";
    // :host sets the three variables the footer style uses, so nothing is inherited from the archived page.
    const host = `:host{display:block;--accent:${accent};--grey:#dfdfdf;--sans:system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif}`;
    return `${START}
<div id="nwrc-footer"><template shadowrootmode="open"><style>
${host}
${css.trim()}
</style>
${m[0]}</template></div>
<script>
// Some archived pages leave the browser's default 8px margin around the page. Cancel it so the footer runs edge to edge, as it does on the current edition.
(function(){var h=document.getElementById("nwrc-footer");if(!h||h.parentNode!==document.body)return;var c=getComputedStyle(document.body);
h.style.marginLeft="-"+c.marginLeft;h.style.marginRight="-"+c.marginRight;h.style.marginBottom="-"+c.marginBottom;})();
</script>
${END}
`;
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
}

function balancedFooter(html) {   // the old footer of an archived page, if it has one
  const open = /<footer\b[^>]*>/i.exec(html);
  if (!open) return null;
  const rx = /<(\/?)footer\b[^>]*>/gi; rx.lastIndex = open.index;
  let depth = 0, m;
  while ((m = rx.exec(html))) { depth += m[1] ? -1 : 1; if (depth === 0) return [open.index, m.index + m[0].length]; }
  return null;
}

export function newPage(html, snippet) {
  const marked = html.indexOf(START), markedEnd = html.indexOf(END);
  if (marked !== -1 && markedEnd !== -1) {   // already has it: replace in place
    return html.slice(0, marked) + snippet.trimEnd() + html.slice(markedEnd + END.length);
  }
  const old = balancedFooter(html);
  if (old) return html.slice(0, old[0]) + snippet + html.slice(old[1]);   // the edition's own footer: swap it
  // The 2018 page lays its content out inside an absolutely positioned <div id="container">, which takes it out of the
  // normal flow; a footer placed after it would sit behind the content. Put the footer at the END of that container instead.
  const box = /<div id="container"[^>]*>/.exec(html);
  if (box) {
    const rx = /<(\/?)div\b[^>]*>/gi; rx.lastIndex = box.index;
    let depth = 0, m;
    while ((m = rx.exec(html))) { depth += m[1] ? -1 : 1; if (depth === 0) return html.slice(0, m.index) + snippet + html.slice(m.index); }
  }
  const at = html.toLowerCase().lastIndexOf("</body>");
  if (at === -1) return null;
  return html.slice(0, at) + snippet + html.slice(at);
}

export function applyFooter(dir, snippet, { check = false } = {}) {
  let changed = 0, same = 0; const stale = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== "assets" && e.name !== "img") walk(p); continue; }   // saved scripts/images, not pages
      if (!e.name.endsWith(".html")) continue;
      const html = fs.readFileSync(p, "utf8");
      const next = newPage(html, snippet);
      if (next === null || next === html) { same++; continue; }
      stale.push(path.relative(ROOT, p));
      if (!check) { fs.writeFileSync(p, next); changed++; }
    }
  };
  walk(dir);
  return { changed, same, stale };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const arg = args.find((a) => !a.startsWith("--"));
  const targets = arg ? [path.resolve(ROOT, arg)]
    : fs.readdirSync(path.join(ROOT, "archive"), { withFileTypes: true }).filter((e) => e.isDirectory() && /^\d{4}$/.test(e.name)).map((e) => path.join(ROOT, "archive", e.name));
  const snippet = renderFooter();
  let staleCount = 0;
  for (const t of targets) {
    const r = applyFooter(t, snippet, { check });
    staleCount += r.stale.length;
    console.log(`${path.relative(ROOT, t)}: ${check ? r.stale.length + " out of date" : r.changed + " pages updated"}, ${r.same} already current`);
  }
  if (check && staleCount) { console.error(`\n${staleCount} archived page(s) do not have the current footer. Run: npm run footer`); process.exit(1); }
}
