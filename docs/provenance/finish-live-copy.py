# Adds the yellow "archived copy" note bar to every page of a downloaded edition.
# Usage: python3 finish-live-copy.py <edition folder> <year> <"original address"> <"date text"> [hide-ms-chrome]
import sys,os,re
d,year,orig,when=sys.argv[1:5]; hide=len(sys.argv)>5
css='#archive-note{font:14px/1.4 system-ui,sans-serif;background:#fff8d6;color:#222;border-bottom:1px solid #d9c96a;padding:8px 14px;text-align:center;position:relative;z-index:9999}\n#archive-note a{color:#0b4ea2}\n'
if hide: css+='/* Archive-only: this copy keeps no scripts, so the Microsoft header/footer (which need them) are hidden. */\n#banner,uhf-header,uhf-footer,div[ms\\.pgarea="social"],#ms-cookie-banner,#epb,#player,#mq{display:none!important}\n'
for root,_,fs in os.walk(d):
    if os.sep+"assets" in root+os.sep: continue
    for f in fs:
        if not f.endswith(".html"): continue
        p=os.path.join(root,f); t=open(p,encoding="utf-8").read()
        if 'id="archive-note"' in t: continue
        t=t.replace("</head>",'<style id="archive-note-style">\n'+css+'</style></head>',1)
        t=re.sub(r"(<body\b[^>]*>)",lambda m:m.group(1)+f'\n<div id="archive-note">Archived copy of the {year} workshop site (now the Neurodiversity at Work Research Conference series), copied from the original site on {when}. Original address: <a href="{orig}">{orig}</a></div>',t,count=1,flags=re.I)
        open(p,"w",encoding="utf-8").write(t)
