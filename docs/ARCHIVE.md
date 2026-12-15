# The archive: time capsules of past editions

Each past edition is kept **as it was published**, including its own CSS, images and quirks, with two deliberate additions: the Back to Home button and the shared footer (see "The Back to Home button" and "The shared footer" below). Editions are never rebuilt with the current templates, so later design changes can never alter or break an old site.

| Edition | Stored in | Source | Saved |
|---|---|---|---|
| 2018 | `archive/2018/` -> `/2018/` | University of Washington iSchool event page | Internet Archive snapshot of 2026-06-15. 1 page, styles, images |
| 2019 | `archive/2019/` -> `/2019/` | Microsoft Research event page | Snapshot of 2026-06-14. 1 page, styles, images |
| 2021 | `archive/2021/` -> `/2021/` | Microsoft Research event site (5 pages: Call for Participation, Program, Submissions, High School Contest, Music Performance) | Copied from the live site on 2026-12-15, JavaScript kept, Microsoft header/footer removed |
| 2022 | `archive/2022/` -> `/2022/` | Microsoft Research event site (3 pages: Overview, Agenda, Submissions) | Copied from the live site on 2026-12-15 (no JavaScript) |
| 2023 | `archive/2023/` -> `/2023/` | UW Neurodiversity site (6 pages: overview (the main page), agenda, submissions, registration, sponsorship, location) | Snapshot of 2025-11-04 |
| 2024 | `archive/2024/` -> `/2024/` | Our own site | Exact copy as published 2026-11-11. 7 pages, 15 images, 20 paper PDFs |
| 2025 | `archive/2025/` -> `/2025/` | Our own site | Exact copy as published 2026-11-11 |
| 2026 | `archive/2026/` -> `/2026/` | Our own site | Exact copy as published 2026-11-11 |
| 2027 | `content/` (live, in progress) | | Will be frozen to `archive/2027/` after the conference |

The 2024-2026 folders were byte-for-byte copies of what was served at `https://ndatworkresearch.org/<year>/` on 2026-11-11 (downloaded by crawling every link; the crawl log is in `docs/provenance/crawl-log.txt`). Two things in them are original defects (there may be others) that were deliberately **not** repaired: `2024/` links to a `script.js` that was never published (404), and the 2026 Overview page's `<title>` says 2025. Correcting them would stop it being a time capsule.

`docs/provenance/root-snapshot-2026-11-11/` holds the old root-level site (a 2027 draft cloned from 2026) as it was before this migration, for reference only. It is not published.

## Editions 2018-2023: recovered from the Internet Archive
These were hosted by the University of Washington and Microsoft Research, and one link had already died (2023 returned 404 on 2026-11-11). They were downloaded from Wayback Machine snapshots (`docs/provenance/wayback-archiver.py` is the script that did it) and stored here so they no longer depend on anyone else. Each folder has an `ARCHIVE-NOTE.txt` listing the pages saved, the original addresses and anything that could not be recovered.

What these copies are, and are not:
* **Faithful to the content and look**: text, tables, images and stylesheets were saved and every link between saved pages was rewritten to work locally. Links to pages that were not saved point to the original address.
* **Not byte-for-byte originals.** Unlike 2024-2026 they come through a third-party archive, so we only have what it captured. JavaScript was removed (tracking scripts, menus, cookie banners), the Microsoft Research site-wide header/footer menus are hidden because they only worked with JavaScript, and a yellow note bar at the top of each page states where the copy came from.
* **Missing items** are listed in each `ARCHIVE-NOTE.txt` (a few fonts, icons and images the archive never captured). The 2018 UW page and the 2019/2021/2022 Microsoft pages are single event pages: their tabs such as Agenda were part of the same page or were not captured by the archive.
* The Wayback snapshots themselves remain the fallback if anything is missing: see the original addresses in each note.

Rights note: these pages were written by the conference organizers but hosted and branded by UW and Microsoft (logos, site templates). Confirm the team is comfortable republishing them before making the site public.

## Rules
1. Never edit anything under `archive/` by hand (the Back to Home button and the shared footer below are added by scripts, and are the only exceptions). To fix an error, add a visible correction note outside the capsule and tell the committee.
2. `npm run freeze` refuses to overwrite an existing `archive/<year>/`.
3. Only the top-level site and `/20xx/` folders are public; `content-archive/<year>/` (the source text) is for the record and is not published.

## The Back to Home button

Every page of every archived edition has a **Back to Home** button at the top-left, above that edition's own navigation. It links to `/index.html`, the main page of the **current** edition, so it never needs changing when a new edition is published.

* It is inserted right after the page's `<body>` tag by `scripts/add-back-button.mjs`, as a small block that carries its own styles (it does not depend on, or alter, the edition's CSS). Where an edition pins its navbar to the top of the window (2024-2026), the script keeps that navbar just below the button.
* The script is safe to run again: pages that already have the button are skipped. `npm run freeze` runs it automatically on each newly archived edition.
* Run `node scripts/add-back-button.mjs` to re-apply it to all editions, for example after restoring an archive from a backup. To change the button's wording, colour or link, edit that one script and run it again (pages with an older version of the button are replaced).
* Because it is a script and not a hand edit, this is the one change to the capsules; the rest of each page is untouched.

### 2021 and 2022 were copied from the live Microsoft sites

The 2021 and 2022 editions were first saved from the Internet Archive and were then replaced with copies of the original pages (the live sites were still up on 2026-12-15), which are more complete (5 and 3 pages instead of 2 and 1).

* **2021** keeps the site's own JavaScript (jQuery, the page-tab scripts and so on), stored locally. Removed: Microsoft's tracking, consent and analytics scripts, the Microsoft top navigation bar, and the Microsoft footer (the "Follow us:" social icons and corporate links). The embedded YouTube video still loads from YouTube.
* **2022** was copied without JavaScript; Microsoft's header and footer are hidden with CSS, because they need scripts to work.
* Both: pages, styles, images and files were downloaded with `docs/provenance/wayback-archiver.py` (editions `2021-live` and `2022-live`), then `scripts/add-back-button.mjs` added the Back to Home button. These two editions deliberately have no yellow "archived copy" note bar, because the committee owns the original material.
* The pages are Microsoft's material. Confirm that you are allowed to republish them before publishing.

### 2023 page changes

The 2023 "Workshop Home" page was dropped and the Overview page was made the edition's main page (`/2023/index.html`; the old `/2023/overview/` address no longer exists). The Workshop Home button was removed from the button row, and every link that pointed at the Home or Overview page now points at the main page. The header banner, top menus, search box and footers were also removed from these pages, and the page column was widened so the button row fits on one line.

## The shared footer

Every page of every archived edition ends with the **same footer as the current edition** (logo, mission, list of past conferences, co-chair contacts). Its source is one place:

* markup: `src/_includes/footer.njk`; style: `src/assets/css/footer.css`; text: *Footer* settings and the committee in the CMS (`content/series.yml`, `content/committee.yml`, `content/edition.yml`).
* `scripts/apply-footer.mjs` builds the current footer and copies it into every archived page, replacing that edition's own footer (2024-2026 had one; 2018-2023 had none, so it is added at the bottom). It is wrapped in a shadow-DOM container, so an archived page's own CSS cannot change how it looks, and it looks the same everywhere. The 2018 page lays its content out inside an absolutely positioned container, so there the footer is placed at the end of that container.
* It runs automatically at the end of `npm run freeze` and `npm run new-edition`. After editing the footer by hand (template, CSS, or the CMS footer/committee text) run **`npm run footer`** to refresh every archive; `npm run footer -- --check` lists archived pages that are out of date without changing anything.
* Because every archive shows the *current* footer, the contact names and the list of years in the 2018-2026 footers change when the edition changes. This is intended.
