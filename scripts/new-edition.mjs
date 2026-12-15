// Create a new edition to prepare: editions/<year>/.   Usage: npm run new-edition -- 2028 [--carry-over]
// SAFE TO RUN AT ANY TIME: it never touches content/ (the edition that is live now), so the live site cannot change.
//
//   npm run new-edition -- 2028                 starts from the EMPTY template (templates/empty-edition/)
//   npm run new-edition -- 2028 --carry-over    starts from a copy of the live edition, keeping the things that rarely change
//                                               (co-chairs, wording, sponsorship levels) and clearing what is specific to that year
//
// Then edit it in the CMS at /admin/<year>/ (or run "npm run draft -- <year>" to edit and preview locally),
// and when the current edition is over:  npm run freeze -- <current year>   then   npm run promote -- <year>
import fs from "node:fs";
import path from "node:path";
import { ROOT, LIVE, EDITIONS, TEMPLATE, load, dump, ordinal } from "./lib.mjs";

const args = process.argv.slice(2);
const year = args.find((a) => /^\d{4}$/.test(a));
const carry = args.includes("--carry-over");
if (!year) { console.error("Usage: npm run new-edition -- <year> [--carry-over]   e.g. npm run new-edition -- 2028"); process.exit(2); }

const live = load(path.join(LIVE, "edition.yml"));
if (Number(year) <= Number(live.year)) { console.error(`${year} is not after the live edition (${live.year}). New editions must be for a later year.`); process.exit(2); }
const dest = path.join(EDITIONS, year);
if (fs.existsSync(dest)) { console.error(`editions/${year} already exists. Nothing was changed.`); process.exit(2); }

// Edition number: one more than the closest earlier edition (live or draft).
const known = [{ year: Number(live.year), ordinal: live.ordinal }];
if (fs.existsSync(EDITIONS)) for (const d of fs.readdirSync(EDITIONS)) {
  const f = path.join(EDITIONS, d, "edition.yml");
  if (/^\d{4}$/.test(d) && fs.existsSync(f)) { const e = load(f); if (e.ordinal) known.push({ year: Number(d), ordinal: e.ordinal }); }
}
const before = known.filter((k) => k.year < Number(year)).sort((a, b) => b.year - a.year)[0];
const nth = parseInt(before.ordinal, 10) + 1;

fs.mkdirSync(EDITIONS, { recursive: true });
const T = (f) => path.join(dest, f);
const save = (f, o) => fs.writeFileSync(T(f), dump(o));
const TBD = "TBD";

if (!carry) {
  fs.cpSync(TEMPLATE, dest, { recursive: true });
  fs.rmSync(T("README.md"), { force: true });
  // Only facts that are the same every year are filled in.
  const e = load(T("edition.yml"));
  save("edition.yml", {
    ...e, year, ordinal: ordinal(nth), short_title: `NWRC ${year}`, title: live.title,
    contact_email: live.contact_email, country: live.country, accent_color: live.accent_color,
  });
} else {
  // Same rules as before: keep what rarely changes, clear what belongs to the finished year.
  fs.cpSync(LIVE, dest, { recursive: true });
  fs.copyFileSync(path.join(TEMPLATE, "series.yml"), T("series.yml"));   // shared series settings stay in content/series.yml
  const edition = load(T("edition.yml"));
  const prev = String(live.year);
  save("edition.yml", {
    ...edition,
    year, ordinal: ordinal(nth), short_title: `NWRC ${year}`, status: "upcoming",
    start_date: `${year}-06-01`, end_date: `${year}-06-03`,   // PLACEHOLDER: set the real dates in the CMS
    banner_alt: `${ordinal(nth)} ${edition.title}, ${year}. REPLACE THIS TEXT once the new banner picture is uploaded.`,
    format_details: "",
  });
  const home = load(T("home.yml"));
  save("home.yml", { ...home, alert: { text: "", style: "warning" }, theme_heading: "Conference Theme - TBD" });
  save("program.yml", { ...load(T("program.yml")), days: [], paper_sessions: [] });
  const sub = load(T("submission.yml"));
  save("submission.yml", { ...sub, status: "upcoming", alert_text: "", how_to_submit: { deadline: TBD, system_name: sub.how_to_submit?.system_name || "", system_url: "", notes: "" } });
  save("registration.yml", { ...load(T("registration.yml")), alert: { text: `Registration details for ${year} - coming soon`, style: "info" }, register_url: "", fees: [], fees_footnote: "", sections: [] });
  save("location.yml", { alert: { text: "", style: "info" }, blocks: [{ type: "text", heading: "Conference venue", body: "Venue details, directions, parking, travel and hotel information will be posted here." }] });
  save("sponsorships.yml", { ...load(T("sponsorships.yml")), levels_note: `Levels and amounts carried forward from ${prev} - confirm for ${year}.` });
  save("sponsors.yml", { ...load(T("sponsors.yml")), groups: [] });
  save("committee.yml", { ...load(T("committee.yml")), program_committee_note: `Program Committee members for ${year} - TBD.`, program_committee: [] });
}

console.log(`
Created editions/${year}/ (${ordinal(nth)} edition) from ${carry ? "a copy of the live edition" : "the empty template"}.
The live site (content/, ${live.year}) was not touched.

Next:
  - Edit it in the CMS after you push it: open https://ndatworkresearch.org/admin/ and choose the ${year} draft
    (or locally:  npm run draft -- ${year}  to preview it)
  - See what is still to do:   npm run check -- editions/${year}
  - When ${live.year} is over:  npm run freeze -- ${live.year}   and then   npm run promote -- ${year}
`);
