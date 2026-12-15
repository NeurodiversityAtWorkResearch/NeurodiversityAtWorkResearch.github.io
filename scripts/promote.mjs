// Make a prepared edition the live one.   Usage: npm run promote -- 2028
// DEVELOPER TASK, once, after "npm run freeze -- <current year>" has preserved the edition that is live now.
//   1. checks that editions/<year>/ passes every content check (nothing incomplete can go live)
//   2. replaces content/ with editions/<year>/   (the shared series settings are kept and merged; pictures no longer used are removed)
//   3. removes editions/<year>/ and refreshes the footer on every archived edition
// Nothing is lost: the edition being replaced was saved by freeze in archive/<year>/ and content-archive/<year>/.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, LIVE, EDITIONS, load, dump, mergeSeries, walk } from "./lib.mjs";

const year = process.argv[2];
if (!/^\d{4}$/.test(year || "")) { console.error("Usage: npm run promote -- <year>   e.g. npm run promote -- 2028"); process.exit(2); }
const draft = path.join(EDITIONS, year);
if (!fs.existsSync(draft)) { console.error(`editions/${year} does not exist. Create it first:  npm run new-edition -- ${year}`); process.exit(2); }
const live = load(path.join(LIVE, "edition.yml"));
const prev = String(live.year);
if (Number(year) <= Number(prev)) { console.error(`${year} is not after the live edition (${prev}).`); process.exit(2); }
for (const d of [path.join("archive", prev), path.join("content-archive", prev)])
  if (!fs.existsSync(path.join(ROOT, d))) { console.error(`${d} does not exist. Run "npm run freeze -- ${prev}" first so ${prev} is preserved. Nothing was changed.`); process.exit(2); }

console.log(`Checking editions/${year} ...`);
try { execFileSync("node", ["scripts/check.mjs", `editions/${year}`], { cwd: ROOT, stdio: "inherit" }); }
catch { console.error(`\neditions/${year} is not ready. Fix the problems above, then run this again. Nothing was changed.`); process.exit(1); }

// ---- new series.yml: shared settings + this edition's overrides, previous edition added
const series = mergeSeries(load(path.join(draft, "series.yml")));

// ---- content/ ← editions/<year>/
for (const f of fs.readdirSync(draft)) {
  if (!/\.ya?ml$/.test(f) || f === "series.yml") continue;
  fs.copyFileSync(path.join(draft, f), path.join(LIVE, f));
}
fs.writeFileSync(path.join(LIVE, "series.yml"), "# SERIES: things that stay the same from year to year.\n# Past editions, oldest first. The current edition is added automatically.\n" + dump(series));

// Pictures: keep only what the new edition uses (the old edition's pictures are kept in content-archive/<year>/).
const used = new Set();
for (const f of fs.readdirSync(LIVE).filter((x) => /\.ya?ml$/.test(x)))
  for (const m of fs.readFileSync(path.join(LIVE, f), "utf8").matchAll(/\/assets\/media\/([^\s"')]+)/g)) used.add(m[1]);
const liveMedia = path.join(LIVE, "media"), draftMedia = path.join(draft, "media");
if (fs.existsSync(draftMedia)) for (const f of fs.readdirSync(draftMedia)) if (f !== ".gitkeep") fs.copyFileSync(path.join(draftMedia, f), path.join(liveMedia, f));
for (const f of fs.readdirSync(liveMedia)) if (!used.has(f)) fs.rmSync(path.join(liveMedia, f), { force: true });
fs.rmSync(draft, { recursive: true, force: true });

execFileSync("node", ["scripts/apply-footer.mjs"], { cwd: ROOT, stdio: "inherit" });   // the footer now follows the new current edition
console.log(`
${year} is now the live edition (content/). ${prev} stays available at /${prev}/.
Next:  npm run check   then   git add -A && git commit -m "Start ${year}" && git push
`);
