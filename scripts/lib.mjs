import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const load = (file) => yaml.load(fs.readFileSync(file, "utf8"), { schema: yaml.CORE_SCHEMA });
export const dump = (obj) => yaml.dump(obj, { lineWidth: -1, noRefs: true, quotingType: '"' });
export const loadContent = (dir) => {
  const out = {};
  for (const f of fs.readdirSync(dir)) if (/\.ya?ml$/.test(f)) out[f.replace(/\.ya?ml$/, "")] = load(path.join(dir, f));
  return out;
};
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
