// Eleventy configuration for the Neurodiversity at Work Research Conference site.
//
// MAINTAINED BY: a developer. Content editors never need to open this file.
//
// How the project is organised
//   content/   -> everything the conference team edits (YAML text + media). Edited through Sveltia CMS at /admin/live/ (/admin/ lists every edition).
//   src/       -> templates, layouts, CSS, JS. Developer-owned.
//   archive/   -> frozen "time capsule" copies of past editions. Never edited; copied to the site as-is.
//
// Build modes (environment variables)
//   (none)               Normal build of the CURRENT edition to _site/ (root of the web site) + archive/ copied alongside.
//   CONTENT_DIR=...      Build from a different content folder (e.g. examples/edition-2026) to test the template.
//   FREEZE_YEAR=2027     Build the current edition so that it works from /2027/ and write it to _freeze/2027/.
//                        scripts/freeze.mjs wraps this and moves the result into archive/2027/.

import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { mergeSeries, isDraftDir, draftCmsConfig, adminLandingHtml } from "./scripts/lib.mjs";
import MarkdownIt from "markdown-it";

const CONTENT_DIR = process.env.CONTENT_DIR || "content";
const FREEZE_YEAR = process.env.FREEZE_YEAR || "";

const md = new MarkdownIt({ html: true, linkify: true, typographer: false, breaks: true });

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parts = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ""));
  return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
};

export default function (eleventyConfig) {
  // ---- Data: YAML files in the content folder become global data (edition, series, home, program, ...)
  // CORE_SCHEMA keeps 2027-06-21 as a plain string instead of turning it into a JS Date.
  // A draft edition (editions/<year>/) inherits the shared series settings; see mergeSeries() in scripts/lib.mjs.
  eleventyConfig.addDataExtension("yml,yaml", (contents, filePath) => {
    const data = yaml.load(contents, { schema: yaml.CORE_SCHEMA });
    if (filePath && path.basename(filePath) === "series.yml" && isDraftDir(filePath)) return mergeSeries(data);
    return data;
  });

  // ---- Filters
  // Placeholders that editors can use inside any text: {{year}} {{ordinal}} {{dates}} {{city}} {{state}} {{venue}} {{host}} {{title}}
  // They are filled from edition.yml so facts like the year or city are typed once and can never go stale.
  function tokens(str, edition = {}) {
    if (str == null) return "";
    const vals = {
      year: edition.year,
      ordinal: edition.ordinal,
      dates: dateRange(edition.start_date, edition.end_date),
      city: edition.city,
      state: edition.state,
      venue: edition.venue_name,
      host: edition.host_institution,
      title: edition.title,
      short_title: edition.short_title,
    };
    return String(str).replace(/\\?\{\\?\{\s*(\w+)\s*\\?\}\\?\}/g, (whole, key) => (vals[key] != null && vals[key] !== "" ? vals[key] : whole));
  }
  function dateRange(a, b) {
    const s = parts(a), e = parts(b || a);
    if (!s) return "";
    if (!e || (s.y === e.y && s.m === e.m && s.d === e.d)) return `${MONTHS[s.m]} ${s.d}, ${s.y}`;
    if (s.y === e.y && s.m === e.m) return `${MONTHS[s.m]} ${s.d}–${e.d}, ${s.y}`;
    if (s.y === e.y) return `${MONTHS[s.m]} ${s.d}–${MONTHS[e.m]} ${e.d}, ${s.y}`;
    return `${MONTHS[s.m]} ${s.d}, ${s.y}–${MONTHS[e.m]} ${e.d}, ${e.y}`;
  }

  eleventyConfig.addFilter("md", function (str) {
    return md.render(tokens(str, this.ctx?.edition || this.context?.environments?.edition));
  });
  eleventyConfig.addFilter("mdInline", function (str) {
    return md.renderInline(tokens(str, this.ctx?.edition || this.context?.environments?.edition));
  });
  eleventyConfig.addFilter("t", function (str) {
    return tokens(str, this.ctx?.edition || this.context?.environments?.edition);
  });
  eleventyConfig.addFilter("longDate", (iso) => {
    const p = parts(iso);
    return p ? `${MONTHS[p.m]} ${p.d}, ${p.y}` : "";
  });
  eleventyConfig.addFilter("dateRange", dateRange);
  // Media paths in content look like /assets/media/foo.jpg. `asset` adds the /YYYY/ prefix when freezing.
  eleventyConfig.addFilter("asset", function (p) {
    if (!p) return "";
    if (/^(https?:)?\/\//.test(p)) return p;
    return eleventyConfig.getFilter("url")(p.startsWith("/") ? p : "/" + p);
  });
  eleventyConfig.addFilter("hasItems", (a) => Array.isArray(a) && a.length > 0);
  eleventyConfig.addFilter("lines", (s) => String(s ?? "").split(/\r?\n/).filter(Boolean));
  eleventyConfig.addFilter("slug", (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));

  // ---- Files copied to the output untouched
  // A draft edition can use the pictures the shared parts of the site use (such as the footer logo) from the live content/media.
  if (isDraftDir(CONTENT_DIR)) eleventyConfig.addPassthroughCopy({ "content/media": "assets/media" });
  eleventyConfig.addPassthroughCopy({ [path.join(CONTENT_DIR, "media")]: "assets/media" });
  eleventyConfig.addPassthroughCopy({ "src/assets/css": "assets/css" });
  eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
  if (!FREEZE_YEAR) {
    eleventyConfig.addPassthroughCopy({ archive: "/" }); // /2024/, /2025/, /2026/ ... exactly as originally published
    eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });
    eleventyConfig.addPassthroughCopy({ "src/admin/config.yml": "admin/live/config.yml" }); // CMS form definitions for the live edition (not processed as a template)
  }
  // Normal build only: write the /admin/ landing page, and give every draft edition in editions/<year>/ its own editing forms at /admin/<year>/ (never a public page).
  if (!FREEZE_YEAR && CONTENT_DIR === "content") {
    eleventyConfig.on("eleventy.after", () => {
      const outRoot = path.resolve(eleventyConfig.directories.output);   // honours --output=...
      fs.mkdirSync(path.join(outRoot, "admin"), { recursive: true });
      fs.writeFileSync(path.join(outRoot, "admin", "index.html"), adminLandingHtml());   // /admin/ lists the live edition and every draft
      const root = path.resolve("editions");
      if (!fs.existsSync(root)) return;
      for (const e of fs.readdirSync(root, { withFileTypes: true })) {
        if (!e.isDirectory() || !/^\d{4}$/.test(e.name)) continue;
        const out = path.resolve(eleventyConfig.directories.output, "admin", e.name);   // honours --output=...
        fs.mkdirSync(out, { recursive: true });
        fs.writeFileSync(path.join(out, "config.yml"), draftCmsConfig(e.name));
        fs.writeFileSync(path.join(out, "index.html"), fs.readFileSync("src/admin/live/index.html", "utf8").replace("<title>NWRC Content Manager</title>", `<title>NWRC Content Manager: ${e.name} draft</title>`));
      }
    });
  }
  eleventyConfig.addWatchTarget(CONTENT_DIR);
  if (FREEZE_YEAR) eleventyConfig.ignores.add("src/admin/**").add("src/404.njk");

  return {
    dir: {
      input: "src",
      includes: "_includes",
      // Content lives outside src/ so editors and developers never touch each other's files.
      data: path.posix.join("..", CONTENT_DIR.split(path.sep).join("/")),
      output: FREEZE_YEAR ? `_freeze/${FREEZE_YEAR}` : "_site",
    },
    pathPrefix: FREEZE_YEAR ? `/${FREEZE_YEAR}/` : "/",
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["njk", "html"],
  };
}
