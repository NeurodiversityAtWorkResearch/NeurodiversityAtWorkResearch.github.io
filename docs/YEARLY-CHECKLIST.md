# Yearly checklist

## A. Prepare the next edition early (any time; the live site is not affected)
You do not have to wait for the conference to end. Future editions are prepared in their own folder, `editions/<year>/`, so nothing you do there can change the edition that is live (`content/`).

**One-click:** GitHub → *Actions* → *Create draft edition* → *Run workflow*, year `2028`. Leave *carry over* off for the blank template, or turn it on to start from a copy of the live edition (keeps co-chairs, wording and sponsorship levels; clears what is specific to the year). Merge the pull request it prepares.

**Or by hand:**
```bash
npm run new-edition -- 2028                 # blank template  (add --carry-over to start from the live edition)
git add -A && git commit -m "Create draft 2028" && git push
```
Edit the draft in the CMS: open `https://ndatworkresearch.org/admin/` and choose the draft (it appears there once the draft is merged and deployed; its own address is `/admin/2028/`). It has the same forms as the live edition. To see it as a web site: `npm run draft -- 2028` (http://localhost:8081/).
`npm run check -- editions/2028` prints what is still missing. Fill it in, in this order:
1. *Conference facts*: dates, city, host, venue wording, banner picture, **banner description**. The accent colour starts as last year's.
2. *Site-wide settings → Footer logo for this edition* (the check will not pass until you upload it).
3. *Overview*: theme and sub-themes. *Committees*: co-chairs and Program Committee.
4. *Submissions*, *Registration*, *Sponsorships*, *Sponsors*, *Location & Hotels*, *Program*: as information becomes available.
5. Hide pages that are not ready in *Menu* (turn off *Visible*), and turn them on when they are.

## B. After the conference is over (organizer)
1. In the **live** edition: *Conference facts* → Status → **Conference is over**. Add a closing note on *Overview* if wanted.
2. Make sure the program, papers and photos are final. This is the version that will be preserved forever.

## C. Freeze the finished edition and switch to the prepared one (developer, or the one-click workflow)
**One-click:** GitHub → *Actions* → *Start next edition* → *Run workflow*, finished year `2027`, next year `2028` (the draft must exist and pass its check). It creates branch `edition-2028`; open and merge a pull request.

**Or by hand:**
```bash
npm ci
npm run freeze -- 2027      # archive/2027/ (static site) + content-archive/2027/ (its source)
npm run promote -- 2028     # runs the 2028 check, makes editions/2028/ the live edition (content/), adds 2027 to the footer,
                            # and refreshes the footer on every archived edition
git add -A && git commit -m "Archive 2027 and start 2028" && git push
```
`promote` refuses to run, and changes nothing, if the finished edition has not been frozen or the draft does not pass `npm run check -- editions/2028`.
Then open `https://ndatworkresearch.org/2027/` and click through every page. `/2027/` is now a time capsule: do not edit it again.

## D. Before announcing
Ask a developer or run `npm run check` (it also runs automatically on every save) and click through the site on a phone.

## E. Yearly developer chores
* Update dependencies (`npm outdated`); upgrade the pinned Sveltia CMS version on a test branch.
* Check that links to editions hosted elsewhere still work (see [ARCHIVE.md](ARCHIVE.md)).
* Confirm domain renewal, HTTPS certificate, and who has access to the repository and registrar.
