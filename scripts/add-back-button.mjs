// Adds a "Back to Home" button to the top of every page of a frozen (archived) edition,
// so visitors can return to the CURRENT edition's main page (/index.html).
// It is the ONLY change ever made to an archived edition. Safe to re-run (it skips pages already done).
// Usage: node scripts/add-back-button.mjs            -> every edition in archive/
//        node scripts/add-back-button.mjs archive/2027   -> one edition   (freeze.mjs does this automatically)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT } from "./lib.mjs";

const MARK = "data-nwrc-back-home";
const VERSION = 'data-nwrc-back-home="2"';
const SNIPPET = `<div id="nwrc-back-bar" ${VERSION}><a href="/index.html"><span aria-hidden="true">&larr;</span> Back to Home</a></div>
<style>
#nwrc-back-bar{display:block!important;box-sizing:border-box!important;margin:0!important;padding:8px 16px!important;background:#fff!important;border-bottom:1px solid #d8d8d8!important;text-align:left!important;position:relative!important}
#nwrc-back-bar a{display:inline-flex!important;align-items:center!important;gap:8px!important;box-sizing:border-box!important;min-height:44px!important;padding:10px 18px!important;border-radius:999px!important;background:#661109!important;color:#fff!important;font:700 14px/1.4 Montserrat,"Helvetica Neue",Arial,system-ui,sans-serif!important;text-decoration:none!important;border:0!important}
#nwrc-back-bar a:hover,#nwrc-back-bar a:focus{background:#4a0c06!important;color:#fff!important;text-decoration:none!important}
#nwrc-back-bar a:focus-visible{outline:3px solid #000!important;outline-offset:2px!important}
</style>
<script ${MARK}-script>
// Some editions pin their navbar to the top of the window; keep that navbar just below this button instead of underneath it.
(function(){var bar=document.getElementById("nwrc-back-bar"),pinned=[];
function find(){var all=document.body.querySelectorAll("*");for(var i=0;i<all.length;i++){var e=all[i];if(bar.contains(e)||e.tagName==="SCRIPT"||e.tagName==="STYLE")continue;var c=getComputedStyle(e);if((c.position==="fixed"||c.position==="sticky")&&parseFloat(c.top)===0)pinned.push(e)}}
function place(){var b=Math.max(0,bar.getBoundingClientRect().bottom);for(var i=0;i<pinned.length;i++)pinned[i].style.setProperty("top",b+"px","important")}
function start(){find();place()}
window.addEventListener("scroll",place,{passive:true});window.addEventListener("resize",place);
if(document.readyState==="complete")start();else window.addEventListener("load",start);})();
</script>
`;

export function addBackButton(dir) {
  let changed = 0, skipped = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== "assets") walk(p); continue; }   // "assets" = saved scripts/styles/fonts, not pages
      if (!e.name.endsWith(".html")) continue;
      let html = fs.readFileSync(p, "utf8");
      if (html.includes(VERSION)) { skipped++; continue; }
      const html0 = html.includes(MARK) ? html.replace(/\n?<div id="nwrc-back-bar"[\s\S]*?<\/style>\n(?:<script data-nwrc-back-home-script>[\s\S]*?<\/script>\n)?/, "") : html;
      const all = [...html0.matchAll(/<body\b[^>]*>/gi)];   // the LAST <body>: some old pages repeat it inside an Internet Explorer comment
      const m = all.length ? all[all.length - 1] : null;
      if (!m) { skipped++; continue; }
      const at = m.index + m[0].length;
      fs.writeFileSync(p, html0.slice(0, at) + "\n" + SNIPPET + html0.slice(at));
      changed++;
    }
  };
  walk(dir);
  return { changed, skipped };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  const targets = arg ? [path.resolve(ROOT, arg)]
    : fs.readdirSync(path.join(ROOT, "archive"), { withFileTypes: true }).filter((e) => e.isDirectory() && /^\d{4}$/.test(e.name)).map((e) => path.join(ROOT, "archive", e.name));
  for (const t of targets) { const r = addBackButton(t); console.log(`${path.relative(ROOT, t)}: ${r.changed} pages updated, ${r.skipped} already done or not a page`); }
}
