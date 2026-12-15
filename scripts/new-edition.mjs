// Start the next edition.   Usage: npm run new-edition -- 2028
// DEVELOPER TASK (or a trained organizer), after "npm run freeze -- <previous year>".
// Keeps the things that rarely change (committee co-chairs, mission, sponsorship levels, call-for-papers wording)
// and clears everything specific to the finished year (program, fees, sponsors, hotels, dates...).
import fs from "node:fs";
import path from "node:path";
import { ROOT, load, dump, ordinal } from "./lib.mjs";

const year = process.argv[2];
if (!/^\d{4}$/.test(year || "")) { console.error("Usage: npm run new-edition -- <year>   e.g. npm run new-edition -- 2028"); process.exit(2); }
const C = (f) => path.join(ROOT, "content", f);
const edition = load(C("edition.yml"));
const prev = String(edition.year);
if (prev === year) { console.error(`content/ is already the ${year} edition.`); process.exit(2); }
if (!fs.existsSync(path.join(ROOT, "archive", prev))) { console.error(`archive/${prev} does not exist. Run "npm run freeze -- ${prev}" first so ${prev} is preserved.`); process.exit(2); }
const save = (f, o) => fs.writeFileSync(C(f), dump(o));
const TBD = "TBD";

const nth = parseInt(edition.ordinal, 10) + (Number(year) - Number(prev) > 0 ? 1 : 0);
save("edition.yml", {
  ...edition,
  year, ordinal: ordinal(nth), short_title: `NWRC ${year}`, status: "upcoming",
  start_date: `${year}-06-01`, end_date: `${year}-06-03`,   // PLACEHOLDER: set the real dates in the CMS
  banner_alt: `${ordinal(nth)} ${edition.title}, ${year}. REPLACE THIS TEXT once the new banner picture is uploaded.`,
  format_details: "",
});
const home = load(C("home.yml"));
save("home.yml", { ...home, alert: { text: "", style: "warning" }, theme_heading: "Conference Theme - TBD" });
save("program.yml", { ...load(C("program.yml")), days: [], paper_sessions: [] });
const sub = load(C("submission.yml"));
save("submission.yml", { ...sub, status: "upcoming", alert_text: "", how_to_submit: { deadline: TBD, system_name: sub.how_to_submit?.system_name || "", system_url: "", notes: "" } });
save("registration.yml", { ...load(C("registration.yml")), alert: { text: `Registration details for ${year} - coming soon`, style: "info" }, register_url: "", fees: [], fees_footnote: "", sections: [] });
save("location.yml", { alert: { text: "", style: "info" }, blocks: [{ type: "text", heading: "Conference venue", body: "Venue details, directions, parking, travel and hotel information will be posted here." }] });
save("sponsorships.yml", { ...load(C("sponsorships.yml")), levels_note: `Levels and amounts carried forward from ${prev} - confirm for ${year}.` });
save("sponsors.yml", { ...load(C("sponsors.yml")), groups: [] });
save("committee.yml", { ...load(C("committee.yml")), program_committee_note: `Program Committee members for ${year} - TBD.`, program_committee: [] });
const series = load(C("series.yml"));
if (!series.previous_editions.some((e) => String(e.year) === prev)) series.previous_editions.push({ year: prev, url: `/${prev}/index.html` });
save("series.yml", series);

// The footer lists every past edition and shows the current co-chairs, so every archived edition must be refreshed to match.
import { execFileSync } from "node:child_process";
execFileSync("node", ["scripts/apply-footer.mjs"], { cwd: ROOT, stdio: "inherit" });

console.log(`
content/ is now the ${year} edition (${ordinal(nth)}). Open /admin/ and work through the checklist in docs/YEARLY-CHECKLIST.md:
  - set the real dates, city and venue under "Conference facts"
  - upload the new banner and replace its screen-reader description
  - check the co-chairs, sponsorship levels and call-for-papers wording carried over from ${prev}
Then run:  npm run check
`);
