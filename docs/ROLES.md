# Who maintains what

The site is split on purpose so that **people who know the conference never need to touch code, and developers never need to touch the content.**

```
content/        <- conference team edits (through the CMS: start at /admin/)      text, dates, program, pictures
src/            <- developer edits                                         page layouts, styles, scripts
src/admin/      <- developer edits                                         the CMS forms (config.yml)
archive/        <- nobody edits                                            frozen time capsules of past years
scripts/, .github/, eleventy.config.js, package.json <- developer          build, checks, hosting, automation
```

## Part 1. What conference organizers and domain experts can own (no coding)

Everything in `content/` is edited through forms in **Sveltia CMS** (`https://ndatworkresearch.org/admin/`, which lists every edition). Every save becomes a Git commit, so nothing is ever lost and any change can be undone.

| Task | Where in the CMS | Notes |
|---|---|---|
| Year, edition number, dates, city, host, venue wording | 1. Conference facts | Typed once; the whole site updates (headings, dates, "9th", page titles). |
| Banner picture and accent color | 1. Conference facts | The picture itself is made by a designer. The CMS needs a plain-text description of it (accessibility). |
| Mark the conference as over | 1. Conference facts → Status | Adds the "This Year's Conference is Over" notice. |
| Overview text, theme, sub-themes, aims | 2. Overview | Rich-text editor. |
| Program: days, schedule rows, rooms, keynote bios and photos, paper sessions, authors | 3. Program | Add days, rows and papers with the **+** buttons; drag to reorder. |
| Open or close the call for papers; deadline; submission-system link; guidelines wording | 4. Submissions | Status dropdown switches the notice and the "How to Submit" box. |
| Fees, deadlines, scholarship, cancellation policy, "Register" button link | 5. Registration | Add the registration link when the payment system is ready. |
| Venue, directions, parking maps, hotels and booking links, local tips | 6. Location & Hotels | Build the page from text, picture, video and hotel blocks. |
| Sponsorship levels and benefits | 7. Sponsorships | |
| Sponsor logos and tiers | 8. Sponsors | Upload a logo, write its description, add a link. |
| Co-chairs and the Program Committee list | 9. Committees | |
| Hide a page until ready, rename or reorder menu tabs | Site-wide settings → Menu | A hidden page does not exist publicly. |
| Footer mission statement, list of past conferences | Site-wide settings → Footer | A developer runs `npm run footer` afterwards so archived editions get the same footer |

Skills needed: a GitHub account that has been given access, and the [Editor guide](EDITOR-GUIDE.md). Domain experts are also the only ones who can judge accuracy, wording, accessibility descriptions, and what is appropriate to publish. Developers cannot do that for them.

**Optional and approachable for a trained organizer:** the yearly rollover can be done with one button (GitHub → Actions → *Start next edition*), which prepares everything on a branch for review. See [YEARLY-CHECKLIST.md](YEARLY-CHECKLIST.md).

## Part 2. What must be configured or maintained by computer science experts

| Area | What it involves | How often |
|---|---|---|
| **Hosting and domain** | GitHub repository, GitHub Pages and the Actions deploy workflow, DNS and HTTPS for `ndatworkresearch.org` (the `CNAME` file), who owns the registrar account | Once; then when ownership changes |
| **CMS login and access** | Granting people write access to the repository; deploying the small OAuth helper (`sveltia-cms-auth`) so editors can sign in with GitHub instead of a personal access token; removing access when people leave; setting `repo:` in `src/admin/config.yml` | Once; then whenever the team changes |
| **CMS form definitions** | `src/admin/config.yml`. Adding, renaming or removing an editable field. Every new field must also be used in a template, otherwise it appears in the CMS but changes nothing | When the site needs a new kind of content |
| **Templates and layout** | `src/*.njk`, `src/_includes/`. New page types, new sections, structural changes | When the design changes |
| **Styling and accessibility** | `src/assets/css/site.css`. Colors and contrast, responsive behavior, keyboard and screen-reader behavior, re-testing after changes | When the design changes |
| **Build and quality gate** | `eleventy.config.js`, `scripts/check.mjs`, `.github/workflows/`. The check blocks deployment if content is broken (missing picture descriptions, broken links, unfilled `{{placeholders}}`) | Rarely |
| **Dependencies and security** | Upgrading Eleventy, markdown-it, js-yaml; **Sveltia CMS is pinned to an exact version in `src/admin/index.html`** and should be upgraded deliberately and tested on a branch; reading Dependabot alerts | A few times a year |
| **Yearly freeze (time capsule)** | `npm run freeze -- <year>` builds the finished edition at `/<year>/` and stores it in `archive/<year>/`; `npm run promote -- <next year>` then makes the prepared draft (`editions/<next year>/`) the live edition. Verifying that the frozen copy looks right; making sure `archive/` is never edited by hand (the Back to Home button is added by script) | Once a year (can be delegated to the one-click workflow after the first successful run) |
| **Third-party integrations** | Registration payment provider, Google Forms, HotCRP submission site, YouTube embeds, mail forwarding for `info@ndatworkresearch.org` | When providers change |
| **Archive integrity** | 2018-2023 are saved copies from the Internet Archive (see [ARCHIVE.md](ARCHIVE.md)); verify they still load after any hosting change | Yearly |
| **Recovery** | Reverting a bad commit, restoring from Git history, repository backups | Rarely |

## Part 3. The boundary, in one sentence

> If it is **words, numbers, dates, names, links, or pictures about a conference**, it lives in `content/` and a domain expert owns it.
> If it is **how those things are displayed, stored, published, or protected**, it lives everywhere else and a developer owns it.

Things that look like content but are developer work: adding a brand-new kind of section (for example, a "Workshops" page with its own layout), changing what a field means, or putting images inside the free-text areas (they would not survive the yearly freeze; use a "Picture with caption" block instead).

## Guard rails that make shared ownership safe

* **Placeholders instead of repeated facts.** Writing `{{ordinal}}`, `{{year}}`, `{{city}}`, `{{dates}}`, `{{venue}}`, `{{host}}` or `{{short_title}}` in any text inserts the value from *Conference facts*. This removes the class of error where a copied page still says "8th" or "Seattle" (the 2027 draft on the old site had exactly this).
* **Automatic checks.** Every save is checked before it is published. A failing check keeps the previous version of the site online and shows up in the repository's Actions tab.
* **Git history.** Every change records who made it and when, and can be reverted.
* **Time capsules are read-only by convention and by process.** `npm run freeze` refuses to overwrite an existing `archive/<year>/`.
