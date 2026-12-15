// Freeze the current edition into a permanent "time capsule".   Usage: npm run freeze -- 2027
// DEVELOPER TASK, once per year after the conference is over.
//   1. builds the current edition so every link works from /<year>/
//   2. moves the finished static site to archive/<year>/   (never rebuilt; only the Back to Home button and the shared footer are added)
//   3. saves a copy of the content to content-archive/<year>/  (source of truth for the record)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, load } from "./lib.mjs";
import { addBackButton } from "./add-back-button.mjs";

const year = process.argv[2];
if (!/^\d{4}$/.test(year || "")) { console.error("Usage: npm run freeze -- <year>   e.g. npm run freeze -- 2027"); process.exit(2); }
const edition = load(path.join(ROOT, "content/edition.yml"));
if (String(edition.year) !== year) { console.error(`content/edition.yml is for ${edition.year}, not ${year}. Nothing was frozen.`); process.exit(2); }
const dest = path.join(ROOT, "archive", year);
if (fs.existsSync(dest)) { console.error(`archive/${year} already exists. Time capsules are never overwritten. Nothing was changed.`); process.exit(2); }

execFileSync("node", ["scripts/check.mjs"], { cwd: ROOT, stdio: "inherit" });
const tmp = path.join(ROOT, "_freeze");
fs.rmSync(tmp, { recursive: true, force: true });
execFileSync("npx", ["eleventy"], { cwd: ROOT, stdio: "inherit", env: { ...process.env, FREEZE_YEAR: year } });
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.renameSync(path.join(tmp, year), dest);
fs.rmSync(tmp, { recursive: true, force: true });
addBackButton(dest);   // allowed change #1 to a time capsule: a "Back to Home" button
execFileSync("node", ["scripts/apply-footer.mjs"], { cwd: ROOT, stdio: "inherit" });   // the other one: every archived edition shows the current footer
fs.cpSync(path.join(ROOT, "content"), path.join(ROOT, "content-archive", year), { recursive: true });
console.log(`
Frozen ${year}:
  archive/${year}/          the static site, served at /${year}/
  content-archive/${year}/  the text and pictures it was built from

Next:
  1. npm run promote -- <next year>         (makes the prepared draft editions/<next year>/ the live edition; create it earlier with
                                            npm run new-edition -- <next year>)
  2. git add -A && git commit -m "Archive ${year} and start the next edition" && git push
`);
