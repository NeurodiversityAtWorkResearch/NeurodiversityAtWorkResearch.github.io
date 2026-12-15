# Neurodiversity at Work Research Conference: website

Source for <https://ndatworkresearch.org>, the home of the conference series (2018 to date).
Built with **[Eleventy](https://www.11ty.dev/)**, edited with **[Sveltia CMS](https://github.com/sveltia/sveltia-cms)**, stored in **Git**, hosted on **GitHub Pages**.

* The site's root is always the **current edition** (now: **2027, 9th, June 21-23, 2027, College Park, Maryland**).
* Every past edition we host is a frozen **time capsule** at `/2024/`, `/2025/`, `/2026/` ... (`archive/`).
* Editions 2018-2023 were hosted by UW and Microsoft; they were recovered from the Internet Archive and are stored locally too. See [docs/ARCHIVE.md](docs/ARCHIVE.md).

## Where things are

| Folder | What | Who edits |
|---|---|---|
| `content/` | The current edition: YAML text files + `media/` pictures | Conference team, via the CMS at `/admin/live/` |
| `src/` | Page templates, layout partials, CSS, JS | Developer |
| `src/admin/` | Sveltia CMS page (`live/index.html`) and `config.yml` (the editing forms). The `/admin/` landing page and the draft editors are generated at build time | Developer |
| `archive/` | Frozen past editions, copied to the site as published (plus a "Back to Home" button and the shared site footer, both added by script) | Nobody |
| `editions/` | Future editions being prepared (drafts), one folder per year. Same format as `content/`; never public until promoted | Conference team, via the CMS at `/admin/<year>/` (start at `/admin/`, which lists every edition) |
| `templates/empty-edition/` | The blank starting point `npm run new-edition` copies | Developer |
| `content-archive/` | Source text of frozen editions (created by `npm run freeze`) | Nobody |
| `examples/edition-2026/` | The complete 2026 edition expressed in the new content format. A fully filled-in example and a regression test for the template | Developer |
| `scripts/` | `check`, `freeze`, `new-edition`, `promote`, `draft`, `footer` | Developer |
| `docs/` | Documentation | Anyone |

**Start here:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (how it all fits together), [docs/ROLES.md](docs/ROLES.md) (who maintains what), [docs/EDITOR-GUIDE.md](docs/EDITOR-GUIDE.md) (for organizers), [docs/YEARLY-CHECKLIST.md](docs/YEARLY-CHECKLIST.md). **After changing something:** [docs/CHANGELOG.md](docs/CHANGELOG.md) says what to run (`npm run check`, `npm run footer`, ...) and lists the December 2026 changes.

## Developer quick start
```bash
npm ci
npm start                    # http://localhost:8080 with live reload
npm run check                # validates content/ and the build (also runs in CI)
CONTENT_DIR=examples/edition-2026 npm run build   # render the 2026 edition through today's template
npm run build                # production build into _site/
```
Editing the CMS locally: run `npm start`, open `http://localhost:8080/admin/` in Chrome or Edge, pick the edition, and choose **Work with Local Repository** (no login needed).

### First-time setup of hosting (one time)
1. Create the GitHub repository and push this folder to `main`.
2. In `src/admin/config.yml` set `backend.repo` to `owner/repository`.
3. Repository *Settings → Pages → Source: GitHub Actions*; custom domain `ndatworkresearch.org` (the `CNAME` file is already included).
4. Give editors write access (or deploy an OAuth helper; see [docs/ROLES.md](docs/ROLES.md)).

## How it fits together
```
content/*.yml  ──►  Eleventy data cascade  ──►  src/*.njk templates  ──►  _site/*.html
content/media/ ──►  copied to /assets/media/                              + archive/ copied as-is
```
* Content files are plain YAML, one per page or topic (`edition`, `home`, `program`, `submission`, `registration`, `location`, `sponsorships`, `sponsors`, `committee`, `navigation`, `series`).
* Facts that recur (year, ordinal, city, dates) live only in `edition.yml` and are inserted by the templates. In free text, editors write `{{year}}`, `{{ordinal}}`, `{{city}}`, `{{state}}`, `{{dates}}`, `{{venue}}`, `{{host}}`, `{{short_title}}`.
* Existing public addresses are preserved: `/index.html`, `/program.html`, `/submission.html`, `/registration.html`, `/attendees.html`, `/sponsorships.html`, `/organization.html`.
* `npm run freeze -- <year>` renders the current edition with every URL prefixed `/<year>/` and moves it into `archive/`.
* Responsive: breakpoints at 1000 px (tablet), 900 px (menu collapses behind a Menu button) and 600 px (tables become labelled cards; no sideways scrolling). Checked at 375 px and 768 px on every page. Table cell labels come from `data-label` attributes in the templates.
* Accessibility is part of the contract: a skip link, a real `<nav>`, a keyboard-operable mobile menu, `lang`, required picture descriptions (enforced by `npm run check`), and table headers with scope.
