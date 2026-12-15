# Change log and "what do I run after...?"

Written 2026-12-15. Part 1 is a quick guide to what to run after specific changes. Part 2 records what was changed in the December 2026 rebuild session, edition by edition.

## Part 1. What to run after a change

Commands are run in the project folder. `npm run check` and `npm run footer` need Node 20 or newer and `npm install` done once.

| You changed... | Run | Why |
|---|---|---|
| Any conference text or picture through the CMS (`content/`) | `npm run check` | Catches missing alt text, broken links, unfilled placeholders. The deploy runs it too and stops if it fails. |
| **The footer**: `src/_includes/footer.njk`, `src/assets/css/footer.css`, or the footer / co-chair / contact-email text in the CMS | `npm run footer`, then `npm run check` | The footer is copied into every archived edition. Without this the archives show an old footer. `npm run footer -- --check` only lists archived pages that are out of date. |
| Templates, CSS, or JavaScript in `src/` (not the footer) | `npm start` and look at it, then `npm run check` | Only the current edition uses `src/`. Archives are never rebuilt. |
| A new year's edition is over (freeze it) | `npm run freeze -- <year>` | Builds that edition, moves it to `archive/<year>/`, adds the Back to Home button and the shared footer. |
| Preparing a future edition (any time) | `npm run new-edition -- <year>` (add `--carry-over` to start from the live edition) | Creates `editions/<year>/` from the empty template. The live `content/` is not touched. Edit it at `/admin/<year>/`, preview with `npm run draft -- <year>`, and list what is missing with `npm run check -- editions/<year>`. |
| Making the prepared edition live | `npm run freeze -- <old year>` then `npm run promote -- <year>` | Promote runs the draft's check, replaces `content/` with the draft, adds the old year to the footer and refreshes every archive's footer. Then follow `docs/YEARLY-CHECKLIST.md`. |
| Added a field to the CMS forms (`src/admin/config.yml`) | Add it to `templates/empty-edition/` too, then `npm run check` | New editions start from that template; `check` warns if it is missing a field. |
| The Back to Home button (`scripts/add-back-button.mjs`) | `node scripts/add-back-button.mjs` | Re-applies to every archive. Re-running is safe. |
| A page inside `archive/<year>/` by hand (only when you must) | `npm run footer -- --check` | Confirms the footer is still current. Prefer not to edit archives by hand; see `docs/ARCHIVE.md`. |
| Anything, ready to publish | `git add -A`, `git commit`, `git push` on `main` | Every push to `main` runs the **Build and deploy** workflow (check, build, publish to GitHub Pages). |

Publishing notes:

* The site is deployed by GitHub Actions. In the repo, **Settings → Pages → Source** must be **GitHub Actions**.
* Changing the Pages source clears the custom domain. If https://ndatworkresearch.org shows "Site not found", set **Settings → Pages → Custom domain** to `ndatworkresearch.org` and tick **Enforce HTTPS**.
* The local preview is `npm start` (http://localhost:8080/). It rebuilds and reloads when files change. Stop it with Ctrl+C in the terminal where it runs.
* A stale folder can linger in the local `_site/` preview if you delete a page from `archive/` (the preview does not delete old files). Delete `_site/` and restart `npm start`. `_site/` is not committed.

## Part 2. What changed (December 2026)

### Site infrastructure (current edition, 2027)

* Rebuilt on Eleventy 3 with Sveltia CMS. Content (`content/`) is separate from layout (`src/`). Who maintains what: `docs/ROLES.md`.
* Past editions are frozen "time capsules" in `archive/<year>/`, served at `/<year>/`. Details: `docs/ARCHIVE.md`.
* Responsive CSS for tablet and phone.
* Footer headings are maroon (`var(--accent)`).
* 2027 sponsorship page: contact is Kathryn Dow-Burger (kdowburg@umd.edu); the sponsorship levels table is hidden by the new `show_levels: false` setting (a boolean in the CMS). Set it to true when the table is ready.
* New footer logo for 2027, made from the 2027 banner (`content/media/conference-logo-2027.png`). The ribbon was cleaned up and the outer infinity edge rebuilt from a fitted mathematical curve.
* Footer styles moved into their own file, `src/assets/css/footer.css`, shared by the current edition and the archives. Sizes are in pixels so the footer looks the same on every page.

### Future editions (added 2026-12-15, after the first publish)

* New: `editions/<year>/` holds an edition being prepared. It cannot change the live edition because it is a separate folder, has its own CMS forms (`/admin/<year>/`, generated at build time) and is never published.
* New: `templates/empty-edition/`, the blank starting point. `npm run new-edition -- <year>` copies it (`--carry-over` copies the live edition instead). `new-edition` no longer modifies `content/`.
* New: `npm run promote -- <year>` makes a draft live after the old edition is frozen; `npm run draft -- <year>` previews a draft on port 8081; `npm run check -- editions/<year>` lists what a draft still needs.
* Shared series settings (footer name, mission, list of past conferences) now live only in `content/series.yml`; a draft's `series.yml` holds just its overrides (the footer logo).
* New: `/admin/` is now a landing page (generated at build time) listing the live edition and every draft, each with a link to its own editor. The live edition's editor moved to `/admin/live/`. **Update any bookmark of the old `/admin/` editor.**
* Workflows: new *Create draft edition*; *Start next edition* now freezes and promotes a prepared draft.

### Shared footer on every edition

* All 37 archived pages (2018-2026) show the current edition's footer. The 2024-2026 pages had their own footer, which was replaced; 2018-2023 had none, so one was added at the bottom.
* `scripts/apply-footer.mjs` does this (`npm run footer`). It is also run automatically by `freeze` and `new-edition`. The footer sits in a shadow-DOM wrapper, so an archived page's own CSS cannot change it.
* The footer shows the current co-chairs and lists every year, so the old editions' footers change whenever the current edition's footer changes. This is intended.

### Back to Home button on every archived page

* A maroon "Back to Home" button at the top of every archived page links to `/index.html` (the current edition). Added by `scripts/add-back-button.mjs`; `freeze` runs it automatically.

### Archived editions

| Edition | Changes |
|---|---|
| 2018 | "Archived copy" banner, UW iSchool header and footer, Upcoming Events, Calendar iSchool Events title, and iSchool News cards removed. Layout fixes: a hidden inner scroll area that swallowed the first scroll, the diagonal line at the top, and extra whitespace above the title. The footer sits at the end of the content block, because the page's layout takes its content out of normal flow. |
| 2019 | "Archived copy" banner and Microsoft footer removed. |
| 2021 | Replaced with the live Microsoft Research copy (5 pages), JavaScript kept, tracking/consent scripts, Microsoft top navbar and footer removed, YouTube embed kept live. No "Archived copy" banner. |
| 2022 | Replaced with the live Microsoft Research copy (3 pages), no JavaScript, Microsoft header/footer hidden. Registration link replaced by "Registration is now closed." in bold dark red. No banner. |
| 2023 | See below. |
| 2024-2026 | Exact copies of the published sites, plus the Back to Home button and shared footer. |

#### 2023 in detail

* Removed on all pages: "Archived copy" banner, top menu, footer search box, WordPress footer, "Log In" admin bar, purple "Initiative for Neurodiversity and Employment" banner, and the space the admin bar reserved.
* The Workshop Home page was removed; **Overview is now the main page** (`/2023/index.html`; the old `/2023/overview/` address no longer exists). The Workshop Home button was removed and links updated.
* The Keynote Speaker & Panelist Bios page, its button, the "(Read bio here)" notes on the agenda, and the menu entry were removed. 2023 now has 6 pages.
* Registration page: "Click HERE to register for the conference." replaced with "Registration is now closed." (bold dark red).
* Layout: the banner and text are left-justified with half the old left margin; the content column is widened so the button row fits on one line; link spacing on the main page is tighter; the whitespace between banner and button bar is cut by three-quarters; the Day One / Day Two agenda tables are 20% narrower.
* Submissions page (older UW layout): removed the "Neurodiversity Research" banner, breadcrumbs, purple menu, library photo banner and right-hand menu. Added the same "5th Annual" banner as the other pages, with matching spacing. The title is styled like the Overview title.

### Publishing

* Pushed to https://github.com/NeurodiversityAtWorkResearch/NeurodiversityAtWorkResearch.github.io as one commit on top of the existing history (not force-pushed). Workflows: `.github/workflows/deploy.yml` (build and publish) and `start-next-edition.yml`.
* Live at https://ndatworkresearch.org after setting the Pages source to GitHub Actions and re-entering the custom domain.

### Known leftovers

* `archive/2024/script.js` is missing from the original 2024 copy (a 404 in the browser console; pre-existing).
* The 2023 pages still use the UW/WordPress theme for their own styling; only the parts listed above were changed.
