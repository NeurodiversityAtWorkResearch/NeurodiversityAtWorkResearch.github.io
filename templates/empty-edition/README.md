# Empty edition template

The starting point for every new conference edition. `npm run new-edition -- <year>` copies this folder to `editions/<year>/`
and fills in the year, edition number and the few facts that are the same every year (conference name, contact e-mail, accent colour).
Everything else is blank or has a neutral placeholder that `npm run check -- editions/<year>` will list as a to-do.

Keep this folder in step with the CMS forms (`src/admin/config.yml`): when a field is added there, add it here too.
`npm run check` warns if this template is missing a field that `content/` has.
