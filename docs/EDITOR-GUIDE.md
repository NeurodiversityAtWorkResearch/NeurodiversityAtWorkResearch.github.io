# Editor guide (for conference organizers)

You do not need to know how to code. You will use a form-based editor.

## Signing in
1. Open `https://ndatworkresearch.org/admin/` (bookmark it). It lists the editions you can edit: choose **2027 (the live edition)**, or a **draft** for a future year. Past editions are frozen and cannot be edited.
2. Choose **Sign in with GitHub**. (Your developer will tell you if a *personal access token* is needed instead.) You must have been given access to the repository first.

## Making a change
1. Pick a page on the left (for example **3. Program**).
2. Change what you need. Use **+** to add rows, and drag the handle on the left of a row to reorder.
3. Press **Save**. After about one or two minutes the change is live. Nothing else to do.

If you see an error in the *Actions* tab on GitHub afterwards, the change did **not** go live and the old version is still showing. Ask your developer, or read the message: it names the page and the problem in plain English (for example "picture X has no description for screen readers").

## Writing rules that keep the site correct
* **Do not type the year, "9th", the city or the dates into running text.** Type `{{year}}`, `{{ordinal}}`, `{{city}}`, `{{state}}`, `{{dates}}`, `{{venue}}`, `{{host}}` or `{{short_title}}` and the site fills them in from *Conference facts*. Change *Conference facts* once and the whole site is right.
* **Every picture needs a description** for people using screen readers. Describe what is shown ("Map with a red walking route from the parking garage to the building"), not "image". The check fails without it.
* **Link text should make sense on its own.** Write "Register for the conference", not "click here".
* **Times** are free text: `9:20am`. **Dates** use the date picker.
* **Bold, italics, lists and links** are available in the text editor. Do not paste text from Word with colors or fonts; use *Paste as plain text* (Ctrl/Cmd+Shift+V).
* **Pictures:** use the **image** button in a field to upload. Prefer PNG or JPG, under about 1 MB. Banner pictures should keep the same shape as last year's.

## Common jobs
| I want to... | Do this |
|---|---|
| Open the call for papers | 4. Submissions → Submission status → **Open**; fill in *How to Submit*. |
| Close it | Status → **Closed**. |
| Announce the registration link | 5. Registration → *Registration link*. A button appears. |
| Add a sponsor | 8. Sponsors → pick or add a group → **Add Sponsor** → upload logo, write its description. |
| Add a keynote | 3. Program → the day → *Keynote speaker for this day*. |
| Add a hotel | 6. Location & Hotels → the *Hotel list* block → **Add Hotel**. |
| Hide the Program page until it is ready | Site-wide settings → Menu → turn **Visible** off for Program. |
| After the conference | 1. Conference facts → Status → **Conference is over**. |

## If something goes wrong
Every save is a recorded change. Tell your developer the page and the time and they can undo it in seconds. You cannot permanently break the site from the editor.
