// Content and build checker.   Usage: npm run check            (checks content/)
//                              npm run check -- editions/2028     (a draft edition: the output is its to-do list)
//                              CONTENT_DIR=examples/edition-2026 npm run check
// Safe for anyone to run. Prints a plain-English list of problems; exits 1 if any are found.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, LIVE, TEMPLATE, load, loadContent, isDraftDir, walk } from "./lib.mjs";

// Usage: npm run check [-- editions/2028]. With no argument it checks content/ (the live edition).
const CONTENT = process.argv[2] || process.env.CONTENT_DIR || "content";
const contentDir = path.join(ROOT, CONTENT);
const problems = [], warnings = [];
const bad = (m) => problems.push(m);
const warn = (m) => warnings.push(m);
const c = loadContent(contentDir);

// ---- 1. Required facts
for (const k of ["year", "ordinal", "title", "short_title", "start_date", "end_date", "city", "state", "banner_image", "banner_alt", "contact_email"])
  if (!c.edition?.[k]) bad(`Conference facts: "${k}" is empty.`);
if (/REPLACE THIS TEXT/.test(c.edition?.banner_alt || "")) bad("Conference facts: the banner description still says REPLACE THIS TEXT.");
const iso = /^\d{4}-\d{2}-\d{2}$/;
for (const k of ["start_date", "end_date"]) if (c.edition?.[k] && !iso.test(c.edition[k])) bad(`Conference facts: ${k} must look like 2027-06-21.`);
if (c.edition?.start_date > c.edition?.end_date) bad("Conference facts: the last day is before the first day.");
if (c.edition?.start_date && !String(c.edition.start_date).startsWith(String(c.edition.year))) warn(`Conference facts: the start date is not in ${c.edition.year}.`);
if (!/^#[0-9a-fA-F]{6}$/.test(c.edition?.accent_color || "")) bad("Conference facts: accent color must look like #661109.");

// ---- 2. Every picture exists, and has a description for screen readers
const draft = isDraftDir(contentDir);
const liveYear = draft ? load(path.join(LIVE, "edition.yml")).year : null;
const mediaFiles = new Set(fs.readdirSync(path.join(contentDir, "media")));
if (draft) for (const f of fs.readdirSync(path.join(LIVE, "media"))) mediaFiles.add(f);   // a draft shares the live pictures (footer logo)
const used = new Set();
function checkImage(p, alt, where) {
  if (!p) return bad(`${where}: picture is missing.`);
  const m = /^\/assets\/media\/(.+)$/.exec(p);
  if (!m) return bad(`${where}: picture path "${p}" does not start with /assets/media/.`);
  used.add(m[1]);
  if (!mediaFiles.has(m[1])) bad(`${where}: picture file "${m[1]}" was not uploaded.`);
  if (alt !== undefined && !String(alt).trim()) bad(`${where}: picture "${m[1]}" has no description for screen readers.`);
}
checkImage(c.edition?.banner_image, c.edition?.banner_alt, "Banner");
checkImage(c.series?.logo, c.series?.logo_alt, "Footer logo");
for (const p of c.committee?.cochairs || []) checkImage(p.photo, p.name, `Co-chair ${p.name}`);
for (const g of c.sponsors?.groups || []) for (const s of g.sponsors || []) checkImage(s.logo, s.alt || s.name, `Sponsor ${s.name}`);
for (const d of c.program?.days || []) if (d.keynote) checkImage(d.keynote.photo, d.keynote.photo_alt, `Keynote ${d.keynote.name}`);
for (const b of c.location?.blocks || []) if (b.type === "figure") checkImage(b.image, b.alt, "Location picture");
for (const f of mediaFiles) if (!used.has(f) && f !== ".gitkeep" && !(draft && !fs.existsSync(path.join(contentDir, "media", f)))) warn(`Unused picture in media folder: ${f} (safe to delete).`);

if (draft) {
  const liveSeries = load(path.join(LIVE, "series.yml"));
  if (c.series?.logo === liveSeries.logo) bad("Footer logo: still the previous edition's logo. Upload this edition's logo (Site-wide settings > Footer logo for this edition).");
}
if (!(c.committee?.cochairs || []).length) bad("Committees: no co-chairs are listed.");

// ---- 3. Menu
const pages = ["index", "program", "submission", "registration", "attendees", "sponsorships", "organization"];
for (const i of c.navigation?.items || []) if (!pages.includes(i.page)) bad(`Menu: unknown page "${i.page}".`);
for (const p of pages) if (!(c.navigation?.items || []).some((i) => i.page === p)) warn(`Menu: page "${p}" is not in the menu (so it will not be published).`);

// ---- 4. Program sanity
for (const d of c.program?.days || []) {
  if (!iso.test(d.date || "")) bad(`Program: ${d.label} needs a date.`);
  else if (c.edition?.start_date && (d.date < c.edition.start_date || d.date > c.edition.end_date)) warn(`Program: ${d.label} (${d.date}) falls outside the conference dates.`);
}

// ---- 5. Build, then inspect the result
const out = path.join(ROOT, "_check");
fs.rmSync(out, { recursive: true, force: true });
try {
  execFileSync("npx", ["eleventy", `--output=${out}`, "--quiet"], { cwd: ROOT, stdio: "pipe", env: { ...process.env, CONTENT_DIR: CONTENT } });
} catch (e) {
  bad("The site failed to build:\n" + (e.stderr || e.stdout || e.message).toString().split("\n").slice(0, 12).join("\n"));
}
if (fs.existsSync(out)) {
  const html = walk(out, (f) => f.endsWith(".html") && !/\/(20\d\d)\//.test(f));
  for (const f of html) {
    const rel = path.relative(out, f), src = fs.readFileSync(f, "utf8");
    if (/\{\{|\}\}/.test(src.replace(/<script[\s\S]*?<\/script>/g, ""))) bad(`${rel}: contains an unfilled placeholder like {{ ... }}. Check spelling (allowed: year, ordinal, dates, city, state, venue, host, title, short_title).`);
    for (const m of src.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) {
      const t = m[1];
      if (/^\/(20\d\d)\//.test(t)) { if (draft && t.startsWith(`/${liveYear}/`)) continue;   // the live edition is archived when it is frozen, just before promote
        if (!fs.existsSync(path.join(ROOT, "archive", t.slice(1)))) bad(`${rel}: link to ${t} does not exist in archive/.`); continue; }
      const target = path.join(out, t.endsWith("/") ? t + "index.html" : t);
      if (!fs.existsSync(target)) bad(`${rel}: link or picture "${t}" points to nothing.`);
    }
    if (!/<title>[^<]+<\/title>/.test(src)) bad(`${rel}: missing <title>.`);
    const imgs = [...src.matchAll(/<img\b[^>]*>/g)].filter((m) => !/\balt="/.test(m[0]));
    if (imgs.length) bad(`${rel}: ${imgs.length} picture(s) without alt text.`);
  }
  fs.rmSync(out, { recursive: true, force: true });
}

if (CONTENT === "content") {   // keep templates/empty-edition/ in step with the editing forms
  for (const f of fs.readdirSync(TEMPLATE).filter((x) => /\.ya?ml$/.test(x) && x !== "series.yml")) {
    const have = fs.existsSync(path.join(contentDir, f)) ? Object.keys(load(path.join(contentDir, f)) || {}) : null;
    const tpl = Object.keys(load(path.join(TEMPLATE, f)) || {});
    if (have) for (const k of have) if (!tpl.includes(k)) warn(`templates/empty-edition/${f} is missing the field "${k}" that content/${f} has. Add it so new editions start with it.`);
  }
}

if (warnings.length) console.log("Notes:\n" + warnings.map((w) => "  - " + w).join("\n") + "\n");
if (problems.length) { console.log("PROBLEMS:\n" + problems.map((p) => "  x " + p).join("\n")); process.exit(1); }
console.log(`OK: ${CONTENT} passed all checks.`);
