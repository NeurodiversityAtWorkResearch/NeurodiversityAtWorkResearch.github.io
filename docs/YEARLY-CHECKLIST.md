# Yearly checklist

## A. After the conference is over (organizer)
1. *Conference facts* → Status → **Conference is over**. Add a closing note on *Overview* if wanted.
2. Make sure the program, papers and photos are final. This is the version that will be preserved forever.

## B. Freeze the finished edition (developer, or organizer using the one-click workflow)
**One-click:** GitHub → *Actions* → *Start next edition* → *Run workflow*, finished year `2027`, next year `2028`. It creates branch `edition-2028` and you open and merge a pull request.

**Or by hand:**
```bash
npm ci
npm run freeze -- 2027        # archive/2027/ (static site) + content-archive/2027/ (its source)
npm run new-edition -- 2028   # resets content/ for the next edition, adds 2027 to the footer (and refreshes the footer on every archived edition)
git add -A && git commit -m "Archive 2027 and start 2028" && git push
```
Then open `https://ndatworkresearch.org/2027/` and click through every page. `/2027/` is now a time capsule: do not edit it again.

## C. Set up the new edition (organizer, in the CMS)
`new-edition` keeps co-chairs, mission, sponsorship levels and call-for-papers wording, and clears everything specific to the finished year. In order:
1. *Conference facts*: real dates (they start as placeholders), city, host, venue wording, banner picture, **banner description**, accent color, and the footer logo (*Footer* form; the 2027 logo was cut from the 2027 banner).
2. *Overview*: theme and sub-themes.
3. *Submissions*: deadlines and status. Review the evaluation criteria and policy wording (including the AI policy) and the *Registration* intro/co-sponsor sentence, which carry over from last year.
4. *Registration*: fees and deadlines; payment link once ready.
5. *Sponsorships*: confirm levels and amounts; *Sponsors*: add logos as they are confirmed.
6. *Committees*: co-chairs and Program Committee.
7. *Location & Hotels*: venue, maps, hotels.
8. *Program*: when ready, add days and sessions.
9. Hide pages that are not ready in *Menu* (turn off *Visible*) and turn them on when they are.

## D. Before announcing
Ask a developer or run `npm run check` (it also runs automatically on every save) and click through the site on a phone.

## E. Yearly developer chores
* Update dependencies (`npm outdated`); upgrade the pinned Sveltia CMS version on a test branch.
* Check that links to editions hosted elsewhere still work (see [ARCHIVE.md](ARCHIVE.md)).
* Confirm domain renewal, HTTPS certificate, and who has access to the repository and registrar.
