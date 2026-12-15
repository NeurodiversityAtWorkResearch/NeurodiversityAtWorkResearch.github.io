import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const load = (file) => yaml.load(fs.readFileSync(file, "utf8"), { schema: yaml.CORE_SCHEMA });
export const dump = (obj) => yaml.dump(obj, { lineWidth: -1, noRefs: true, quotingType: '"' });
export const LIVE = path.join(ROOT, "content");            // the edition that is on the web site right now
export const EDITIONS = path.join(ROOT, "editions");       // editions being prepared (drafts), one folder per year
export const TEMPLATE = path.join(ROOT, "templates", "empty-edition");

// A draft edition's series.yml only lists what differs for that edition (for example the footer logo). The rest of the
// series (name, mission, list of past conferences) is shared by all editions and lives in content/series.yml.
// A series.yml that has its own previous_editions list is a complete one (content/ itself, examples/) and is used as it is.
export function mergeSeries(overrides) {
  if (overrides && Array.isArray(overrides.previous_editions)) return overrides;
  const base = load(path.join(LIVE, "series.yml"));
  const live = load(path.join(LIVE, "edition.yml"));
  const previous = [...(base.previous_editions || [])];
  if (!previous.some((e) => String(e.year) === String(live.year))) previous.push({ year: String(live.year), url: `/${live.year}/index.html` });
  const own = Object.fromEntries(Object.entries(overrides || {}).filter(([, v]) => v !== "" && v != null));   // a blank value means "same as the shared one"
  return { ...base, ...own, previous_editions: previous };
}
export const isDraftDir = (dir) => path.resolve(dir).startsWith(EDITIONS + path.sep);

export const loadContent = (dir) => {
  const out = {};
  for (const f of fs.readdirSync(dir)) if (/\.ya?ml$/.test(f)) out[f.replace(/\.ya?ml$/, "")] = load(path.join(dir, f));
  if (out.series && !Array.isArray(out.series.previous_editions)) out.series = mergeSeries(out.series);
  return out;
};

// The editing forms for one draft edition: the live form definitions with every path pointed at editions/<year>/.
export function draftCmsConfig(year) {
  const cfg = yaml.load(fs.readFileSync(path.join(ROOT, "src/admin/config.yml"), "utf8"));
  const here = `editions/${year}/`;
  cfg.media_folder = `${here}media`;
  for (const col of cfg.collections || []) {
    col.label = `${col.label} (${year} draft)`;
    for (const f of col.files || []) {
      if (typeof f.file === "string") f.file = f.file.replace(/^content\//, here);
      if (f.file === `${here}series.yml`) {   // only the footer logo differs per edition
        f.label = "Footer logo for this edition (leave blank to keep the shared logo)";
        f.fields = f.fields.filter((x) => ["logo", "logo_alt"].includes(x.name)).map((x) => ({ ...x, required: false }));
      }
    }
  }
  return yaml.dump(cfg, { lineWidth: -1, noRefs: true });
}
export function walk(dir, filter = () => true) {
  const res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res.push(...walk(p, filter));
    else if (filter(p)) res.push(p);
  }
  return res;
}
export const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

// The page at /admin/: one place that lists the live edition and every draft, each with a link to its own editor.
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function adminLandingHtml() {
  const live = load(path.join(LIVE, "edition.yml"));
  const series = load(path.join(LIVE, "series.yml"));
  const drafts = [];
  if (fs.existsSync(EDITIONS)) for (const d of fs.readdirSync(EDITIONS).sort()) {
    const f = path.join(EDITIONS, d, "edition.yml");
    if (/^\d{4}$/.test(d) && fs.existsSync(f)) drafts.push({ year: d, ...load(f) });
  }
  const place = (e) => [e.city, e.state].filter(Boolean).join(", ");
  const card = (href, title, text, tag) => `<a class="card" href="${href}"><span class="tag">${esc(tag)}</span><strong>${esc(title)}</strong><span>${esc(text)}</span></a>`;
  const cards = [card("live/", `${live.year} (the live edition)`, [live.ordinal && `${live.ordinal} edition`, place(live)].filter(Boolean).join(", ") + ". Changes go on the public site after you save.", "Live")]
    .concat(drafts.map((d) => card(`${d.year}/`, `${d.year} draft`, [d.ordinal && `${d.ordinal} edition`, place(d)].filter(Boolean).join(", ") || "Being prepared.", "Draft") ));
  const past = (series.previous_editions || []).map((e) => `<a href="${esc(e.url)}">${esc(e.year)}</a>`).join(", ");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>NWRC Content Manager: choose an edition</title>
<style>
body{font:17px/1.5 system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:46rem;margin:0 auto;padding:32px 20px}
h1{font-size:26px;margin:0 0 4px} h2{font-size:18px;margin:28px 0 10px} p{margin:.4em 0}
.card{display:block;border:1px solid #c9c9c9;border-radius:10px;padding:14px 16px;margin:10px 0;text-decoration:none;color:inherit;background:#fff}
.card:hover,.card:focus{border-color:#661109;box-shadow:0 0 0 2px #66110933}
.card strong{display:block;font-size:19px;color:#661109;margin:2px 0}
.tag{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#eee;border-radius:999px;padding:1px 10px}
.muted{color:#555;font-size:15px}
</style></head><body>
<h1>Content Manager</h1>
<p class="muted">Choose the edition you want to edit. Each one has its own editor, and a change in one never affects another.</p>
<h2>Editions you can edit</h2>
${cards.join("\n")}
<h2>Past editions</h2>
<p>Archived editions are frozen and cannot be edited: ${past}.</p>
<p class="muted">Tip: bookmark this page. To start a new draft edition, ask a developer to run <code>npm run new-edition -- &lt;year&gt;</code> or use the &ldquo;Create draft edition&rdquo; action on GitHub.</p>
</body></html>
`;
}
