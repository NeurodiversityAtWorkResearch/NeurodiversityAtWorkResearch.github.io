// Preview a draft edition on your computer.   Usage: npm run draft -- 2028
// Serves editions/<year>/ at http://localhost:8081/ with live reload, next to (and independent of) the live edition on port 8080.
// To edit its text with the forms, run "npm start" too and open http://localhost:8080/admin/<year>/ (choose Work with Local Repository);
// the preview here reloads when the files change.
// The preview is written to _draft/<year>/ (not saved in Git).
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { ROOT, EDITIONS } from "./lib.mjs";

const year = process.argv[2];
if (!/^\d{4}$/.test(year || "") || !fs.existsSync(path.join(EDITIONS, year))) {
  console.error(`Usage: npm run draft -- <year>   (editions/<year>/ must exist; create it with: npm run new-edition -- <year>)`);
  process.exit(2);
}
console.log(`Previewing the ${year} draft at http://localhost:8081/ (the live edition is not affected). Press Ctrl+C to stop.`);
const child = spawn("npx", ["eleventy", "--serve", "--port=8081", `--output=_draft/${year}`], {
  cwd: ROOT, stdio: "inherit", env: { ...process.env, CONTENT_DIR: path.join("editions", year) },
});
child.on("exit", (c) => process.exit(c ?? 0));
