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
