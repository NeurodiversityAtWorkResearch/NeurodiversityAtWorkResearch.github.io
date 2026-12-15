# Architecture

How the NWRC website is put together, and why. For who maintains what see [ROLES.md](ROLES.md); for what to run after a change see [CHANGELOG.md](CHANGELOG.md); for the archived editions see [ARCHIVE.md](ARCHIVE.md).

## 1. The big idea

The web site has two kinds of pages:

* **The current edition** (2027 now) is generated. Its text and pictures live in plain files in `content/`; its page layout lives in `src/`. Eleventy combines them into HTML. The conference team edits `content/`; developers edit `src/`; the two never share files.
* **Past editions** (2018-2026) are *not* generated. Each one is a finished, frozen copy in `archive/<year>/` that is served exactly as stored. They are rebuilt never; only two scripts touch them (the Back to Home button and the shared footer).

One site serves both: the current edition at `/`, each past edition at `/<year>/`.

## 2. Pieces

| Piece | Where | Role |
|---|---|---|
| Content | `content/*.yml`, `content/media/` | Everything an editor can change: facts, home text, program, registration, sponsors, committee, menu, footer text. Plain YAML, so Git records every edit. |
| Templates | `src/*.njk`, `src/_includes/` | Page layouts (Nunjucks). Each page template reads the YAML. `base.njk` is the shared page shell; `footer.njk`, `nav.njk`, `blocks.njk` and others are partials. |
| Styles and scripts | `src/assets/css/site.css`, `footer.css`, `src/assets/js/nav.js` | Look and feel. `footer.css` is separate on purpose (see section 6). |
| Eleventy config | `eleventy.config.js` | Reads `content/` as global data, defines filters, decides what is copied to the output. |
| CMS | `src/admin/index.html`, `src/admin/config.yml` | **Sveltia CMS**: the editing forms at `/admin/`. `config.yml` declares the fields for each YAML file. It commits edits to `main` through the GitHub API. |
| Archive | `archive/<year>/` | Frozen editions (section 5). |
| Scripts | `scripts/` | `check`, `freeze`, `new-edition`, `add-back-button`, `apply-footer`, shared `lib.mjs`. |
| Automation | `.github/workflows/` | `deploy.yml` (check, build, publish) and `start-next-edition.yml` (yearly rollover). |
| Example | `examples/edition-2026/` | The 2026 edition in the content format; a regression test for the templates. |
| Provenance | `docs/provenance/` | How 2018-2023 were recovered (Wayback Machine and live copies), including the archiver script. |

## 3. How the current edition is built

```
 content/*.yml  ─┐
 content/media/ ─┤                         ┌── pages (index.html, program.html, ...)
                 ├──►  Eleventy  ──►  _site/ ──┤── assets/css, assets/js, assets/media
 src/*.njk      ─┤                         ├── archive/ copied in as-is  → /2018/ ... /2026/
 src/_includes/ ─┘                         └── CNAME, admin/ (the CMS)
```

* `eleventy.config.js` points Eleventy's *data* directory at `content/`, so every YAML file becomes a global variable (`edition`, `series`, `home`, `program`, `committee` ...) available to every template. Input is `src/`, output is `_site/`.
* `src/src.11tydata.js` gives each page its address and drops pages that editors switched off in `content/navigation.yml`.
* **Filters** keep templates simple: `md` / `mdInline` (Markdown), `t` (fills placeholders), `longDate` and `dateRange`, `asset` (rewrites media paths), plus small helpers.
* **Placeholders**: editors can type `{{year}}`, `{{ordinal}}`, `{{dates}}`, `{{city}}`, `{{state}}`, `{{venue}}`, `{{host}}`, `{{title}}` inside any text. They are filled from `content/edition.yml`, so a fact is typed once and cannot go stale.
* **Passthrough copy**: `content/media/` to `/assets/media/`, CSS and JS as they are, and (normal build only) `archive/` to the site root, `src/CNAME`, and the CMS config.
* **Accent colour** comes from `edition.accent_color` and is written into each page as the CSS variable `--accent`.

### Build modes (environment variables)

| Mode | Command | Result |
|---|---|---|
| Normal | `npm run build` / `npm start` | Current edition to `_site/`, with `archive/` copied alongside. `npm start` adds a live-reload server at http://localhost:8080/. |
| Other content | `CONTENT_DIR=examples/edition-2026 npm run build` | Builds from a different content folder (template regression test). |
| Freeze | `FREEZE_YEAR=2027` (used by `npm run freeze`) | Builds so every link and asset works from `/2027/` and writes to `_freeze/2027/`. Leaves out `archive/`, the CMS and the 404 page. |

## 4. Quality gate

`scripts/check.mjs` (`npm run check`) runs before every deploy and fails with plain-English messages. It checks required facts and dates, that every picture exists and has screen-reader text, that the menu is valid, that program days fall inside the conference dates, that no placeholder text is left (such as "REPLACE THIS TEXT"), then does a real build into `_check/` and inspects the HTML for broken links and unfilled placeholders. Links to `/<year>/` must point at an existing archive.

## 5. Archived editions

* Stored in `archive/<year>/`, copied to the site root by Eleventy, so `archive/2024/index.html` is served at `/2024/index.html`.
* **2024-2026**: exact copies of our own published sites.
* **2018-2023**: recovered from the Wayback Machine, and later replaced for 2021 and 2022 by copies from the live Microsoft Research pages. They were then cleaned up by hand at the owners' request (banners, headers, footers and so on; the per-edition list is in `CHANGELOG.md`). 2018's page needs one CSS rule block (`archive-layout-fix`) and 2023's pages carry a similar one.
* **Freezing** (`npm run freeze -- <year>`): runs the check, builds in freeze mode, moves the result to `archive/<year>/`, adds the Back to Home button, applies the shared footer, and saves the source content to `content-archive/<year>/`. It refuses to overwrite an existing archive.
* **Rule**: do not hand-edit archives. The two script-managed additions below are the exception.

### The two scripted additions

| Addition | Script | What it does |
|---|---|---|
| Back to Home button | `scripts/add-back-button.mjs` | Inserts a maroon button bar after `<body>` on every page; links to `/index.html` (the current edition). A small script keeps a pinned navbar below it. Idempotent via a version marker. |
| Shared footer | `scripts/apply-footer.mjs` | Renders the current edition's footer with Eleventy, then writes it into every archived page between `<!-- nwrc-footer:start -->` and `<!-- nwrc-footer:end -->` markers. |

## 6. The shared footer, in detail

The footer must look identical on every page of every edition, and must follow the current edition. Three decisions make that work:

1. **One source.** Markup is `src/_includes/footer.njk`, style is `src/assets/css/footer.css`, text comes from `content/`.
2. **Isolation.** In archives the footer is inside a declarative **shadow DOM** (`<template shadowrootmode="open">`) with the CSS embedded. The archived page's CSS cannot reach in, and the footer's CSS cannot leak out. `:host` supplies the three CSS variables (`--accent`, `--grey`, `--sans`) so nothing is inherited.
3. **Pixel units.** `footer.css` uses px, not rem, because archived pages set their own root font size.

Placement: swaps out an existing `<footer>` (2024-2026); otherwise goes before `</body>`; for 2018 it goes at the end of `<div id="container">` because that container is absolutely positioned. A tiny inline script cancels the browser's default 8px page margin so the footer runs edge to edge. Re-running the script replaces the block between the markers, so pages never get two footers.

## 7. Editing (CMS) flow

1. An editor opens `https://ndatworkresearch.org/admin/` and signs in with GitHub.
2. Sveltia shows forms defined in `src/admin/config.yml`. Saving commits the changed YAML or picture to `main`.
3. The push triggers `deploy.yml`, which checks, builds and publishes. A failed check stops the deploy, so a bad edit never replaces the working site.
4. Locally, `npm start` then `/admin/` with *Work with Local Repository* edits files on disk with no login.

If you add a field to `config.yml` you must also use it in a template, and the reverse.

## 8. Deployment

* Host: **GitHub Pages**, source **GitHub Actions** (Settings → Pages). Custom domain `ndatworkresearch.org`; the `CNAME` file in the build documents it, but with the Actions source the domain must also be entered in the Pages settings (switching the source clears it).
* `deploy.yml`: on push to `main`: `npm ci`, `npm run check`, `npm run build`, upload `_site/`, deploy. Can also be run by hand.
* `start-next-edition.yml`: manual "rollover" run: freezes the finished year and resets `content/` for the next on a new branch `edition-<year>`, for review and merge. It runs `freeze` and `new-edition`, so both the footer and the Back to Home button are applied there too.

## 9. Yearly life cycle

```
 edition 2027 live at /            (content/ = 2027)
        │  conference ends
        ▼
 npm run freeze -- 2027            build in freeze mode → archive/2027/ + content-archive/2027/
        │                          + Back to Home button + shared footer
        ▼
 npm run new-edition -- 2028       content/ reset for 2028; 2027 added to footer and series.yml;
        │                          footer refreshed on every archive
        ▼
 organizers fill in 2028 in the CMS  →  npm run check  →  push to main  →  live
```

Details: [YEARLY-CHECKLIST.md](YEARLY-CHECKLIST.md).

## 10. Rules of thumb

* Content problems: edit `content/` (or the CMS). Look-and-feel problems: edit `src/`. Never both in one change if you can avoid it.
* Never rebuild or hand-edit an archive. Change the footer or the button through their scripts.
* After any footer change run `npm run footer`; after any content change run `npm run check`.
* `_site/`, `_check/`, `_freeze/` and `node_modules/` are build output and are git-ignored.

## 11. Known gaps

* **CMS repository is still a placeholder.** `src/admin/config.yml` has `backend.repo: OWNER/REPO`. Until it is set to `NeurodiversityAtWorkResearch/NeurodiversityAtWorkResearch.github.io`, the hosted CMS at `/admin/` cannot save to GitHub (local editing with `npm start` works). Editors also need write access or an OAuth helper (see ROLES.md).
* `archive/2024/script.js` is missing from the original 2024 copy (harmless 404).
* Archived 2018-2023 pages still load some third-party resources by URL; if those sites go away those parts will not render.
