import sys, os, re, time, hashlib, urllib.request, urllib.error, urllib.parse, html, json
CACHE="./wbcache"   # scratch cache of downloaded responses (created if missing)
os.makedirs(CACHE,exist_ok=True)
OUT=sys.argv[1]
EDITIONS={
 "2018":dict(ts="20260615120408",seeds=["https://ischool.uw.edu/events/2018/04/autism-work-research-workshop"],scope=("ischool.uw.edu","/events/2018/04/autism-work-research-workshop")),
 "2019":dict(ts="20260614232902",seeds=["https://www.microsoft.com/en-us/research/event/2nd-annual-autism-at-work-research-workshop/"],scope=("www.microsoft.com","/en-us/research/event/2nd-annual-autism-at-work-research-workshop")),
 "2021":dict(ts="20250405093551",seeds=["https://www.microsoft.com/en-us/research/event/third-autism-at-work-research-workshop/","https://www.microsoft.com/en-us/research/event/third-autism-at-work-research-workshop/program/"],scope=("www.microsoft.com","/en-us/research/event/third-autism-at-work-research-workshop")),
 "2022":dict(ts="20241219182558",seeds=["https://www.microsoft.com/en-us/research/event/4th-annual-autism-at-work-research-workshop/"],scope=("www.microsoft.com","/en-us/research/event/4th-annual-autism-at-work-research-workshop")),
 "2021-live":dict(ts="live",keepjs=True,remove_ms_chrome=True,seeds=["https://www.microsoft.com/en-us/research/event/third-autism-at-work-research-workshop/"],scope=("www.microsoft.com","/en-us/research/event/third-autism-at-work-research-workshop")),   # live site, JavaScript kept, Microsoft header/footer removed
 "2022-live":dict(ts="live",seeds=["https://www.microsoft.com/en-us/research/event/4th-annual-autism-at-work-research-workshop/"],scope=("www.microsoft.com","/en-us/research/event/4th-annual-autism-at-work-research-workshop")),   # fetched from the live site on 2026-12-15, not from the Wayback Machine
 "2023":dict(ts="20251104000053",seeds=["https://sites.uw.edu/neurodiversity/conferences-workshops-trainings/neurodiversity-at-work-research-workshop/"],scope=("sites.uw.edu","/neurodiversity/conferences-workshops-trainings/neurodiversity-at-work-research-workshop")),
}
only=sys.argv[2:] or list(EDITIONS)
last=[0]
import gzip, zlib
def unz(d):
    if d[:2]==b'\x1f\x8b':
        try: return gzip.decompress(d)
        except Exception: pass
    return d
def fetch(url,ts):
    d,m=_fetch(url,ts)
    return (unz(d) if d is not None else d),m
def _fetch(url,ts):
    key=hashlib.sha1((ts+url).encode()).hexdigest(); cp=os.path.join(CACHE,key)
    if os.path.exists(cp):
        m=json.load(open(cp+".json")); return open(cp,"rb").read(),m
    for attempt in range(3):
        wait=3-(time.time()-last[0]); 
        if wait>0: time.sleep(wait)
        last[0]=time.time(); print('GET',attempt,url[:110],flush=True)
        if ts=="live": req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15","Accept-Encoding":"identity"})
        else: req=urllib.request.Request(f"https://web.archive.org/web/{ts}id_/{url}",headers={"User-Agent":"nwrc-archive-copy/1.0 (preserving conference sites)","Accept-Encoding":"identity"})
        try:
            r=urllib.request.urlopen(req,timeout=40); d=r.read(); m={"ct":r.headers.get("content-type",""),"final":r.geturl()}
            open(cp,"wb").write(d); json.dump(m,open(cp+".json","w")); return d,m
        except urllib.error.HTTPError as e:
            print('HTTP',e.code,flush=True)
            if e.code in (429,503,502,504): time.sleep(20*(attempt+1)); continue
            if e.code in (404,403,410): return None,{"err":e.code}
            return None,{"err":e.code}
        except Exception as e:
            print('ERR',repr(e)[:100],flush=True); time.sleep(10)
    return None,{"err":"giveup"}

TRACKING=re.compile(r"uhf\.microsoft\.com|wcp-consent|monitor\.azure\.com|microsoft-uhf|microsoft-metrics|1DS-init|oneds-tracking|uhf-footer-ccpa|speculationrules|googletagmanager|clarity\.ms",re.I)
def remove_balanced(t,open_re,tag):
    """Remove every element whose opening tag matches open_re, together with its contents (balanced on <tag>)."""
    rx=re.compile(r"<(/?)"+tag+r"(?=[\s>/])[^>]*>",re.I)
    while True:
        m=re.search(open_re,t)
        if not m: return t
        depth=0; end=None
        for mm in rx.finditer(t,m.start()):
            depth+= -1 if mm.group(1) else 1
            if depth==0: end=mm.end(); break
        if end is None: return t
        t=t[:m.start()]+t[end:]
def strip_ms_chrome(t):
    t=remove_balanced(t,r'<div id="banner"[^>]*>',"div")                 # Microsoft top bar / navigation
    t=remove_balanced(t,r'<div ms\.pgarea="social"[^>]*>',"div")        # "Follow us:" social icons
    t=remove_balanced(t,r'<uhf-footer(?=[\s>])[^>]*>',"uhf-footer")      # Microsoft corporate footer
    t=remove_balanced(t,r'<uhf-header(?=[\s>])[^>]*>',"uhf-header")
    return t
def safe(p): return re.sub(r'[^A-Za-z0-9._/-]','_',p)
def main(year):
    cfg=EDITIONS[year]; ts=cfg["ts"]; host,prefix=cfg["scope"]; root=os.path.join(OUT,year)
    pages={}; queue=list(cfg["seeds"]); assets={}; log=[]; seen=set()
    def inscope(u):
        p=urllib.parse.urlparse(u); return p.netloc==host and (p.path.rstrip("/")+"/").startswith(prefix.rstrip("/")+"/")
    def pagepath(u):
        p=urllib.parse.urlparse(u); rel=p.path[len(prefix):].strip("/")
        return safe(os.path.join(rel,"index.html")) if rel else "index.html"
    def assetpath(u):
        p=urllib.parse.urlparse(u); path=safe(p.path.lstrip("/")) or "index"
        if path.endswith("/"): path+="index"
        if p.query: h=hashlib.sha1(p.query.encode()).hexdigest()[:6]; b,e=os.path.splitext(path); path=f"{b}.{h}{e}"
        return f"assets/{p.netloc}/{path}"
    def rel(fromfile,to): return os.path.relpath(to,os.path.dirname(fromfile)).replace(os.sep,"/")
    def getasset(u):
        if u in assets: return assets[u]
        d,m=fetch(u,ts)
        if d is None: log.append(f"MISSING {u} {m}"); assets[u]=None; return None
        lp=assetpath(u); assets[u]=lp
        if "css" in m["ct"] or lp.endswith(".css"):
            txt=d.decode("utf-8","replace")
            def sub(mm):
                ref=mm.group(2).strip()
                if ref.startswith(("data:","#")): return mm.group(0)
                a=urllib.parse.urljoin(u,ref); l=getasset(a)
                return mm.group(1)+rel(lp,l)+mm.group(3) if l else mm.group(0)
            txt=re.sub(r"(url\(\s*['\"]?)([^)'\"]+)(['\"]?\s*\))",lambda mm:sub(mm),txt)
            txt=re.sub(r"(@import\s+['\"])([^'\"]+)(['\"])",lambda mm:sub(mm),txt)
            d=txt.encode()
        os.makedirs(os.path.dirname(os.path.join(root,lp)),exist_ok=True); open(os.path.join(root,lp),"wb").write(d); return lp
    def doc_ok(u): return re.search(r"\.(pdf|docx?|pptx?|xlsx?|zip)$",urllib.parse.urlparse(u).path,re.I) and urllib.parse.urlparse(u).netloc==host
    # pass 1: discover pages
    texts={}
    while queue:
        u=queue.pop(0).split("#")[0]
        if u in seen or len(seen)>=25: continue
        seen.add(u)
        d,m=fetch(u,ts)
        if d is None: log.append(f"MISSING PAGE {u} {m}"); continue
        if "html" not in m["ct"]: continue
        t=d.decode("utf-8","replace"); texts[u]=t; pages[u]=pagepath(u)
        for h in re.findall(r'<a\b[^>]*?href="([^"]+)"',t):
            a=urllib.parse.urljoin(u,html.unescape(h)).split("#")[0]
            a=re.sub(r"^https?://web\.archive\.org/web/\d+[a-z_]*/","",a)
            if inscope(a) and a not in seen and not doc_ok(a) and not re.search(r"\.(jpg|png|gif|css|js)$",a): queue.append(a)
    # pass 2: rewrite and save
    for u,t in texts.items():
        lp=pages[u]; dest=os.path.join(root,lp)
        if cfg.get("keepjs"):
            t=re.sub(r"<script\b[^>]*>.*?</script>",lambda mm:"" if TRACKING.search(mm.group(0)[:1500]) else mm.group(0),t,flags=re.S|re.I)
        else:
            t=re.sub(r"<script\b.*?</script>","",t,flags=re.S|re.I)
        if cfg.get("remove_ms_chrome"): t=strip_ms_chrome(t)
        t=re.sub(r"<noscript>(.*?)</noscript>",r"\1",t,flags=re.S|re.I)
        t=re.sub(r"<link\b[^>]*rel=[\"'](?:preload|prefetch|dns-prefetch|preconnect|modulepreload|alternate|EditURI|pingback|shortlink)[\"'][^>]*>","",t,flags=re.I)
        t=re.sub(r"<meta[^>]+http-equiv=[\"']refresh[\"'][^>]*>","",t,flags=re.I)
        def attr(mm):
            tag,name,q,val=mm.group(1),mm.group(2),mm.group(3),mm.group(4)
            v=html.unescape(val).strip()
            if not v or v.startswith(("data:","mailto:","tel:","#","javascript:")): return mm.group(0)
            a=re.sub(r"^https?://web\.archive\.org/web/\d+[a-z_]*/","",urllib.parse.urljoin(u,v)); a0=a.split("#")[0]; frag="#"+a.split("#")[1] if "#" in a else ""
            isa=tag.lower()=="a"
            if isa:
                if a0 in pages: return f'{mm.group(1)}{name}={q}{rel(lp,pages[a0])}{frag}{q}'
                if doc_ok(a0):
                    l=getasset(a0); 
                    if l: return f'{mm.group(1)}{name}={q}{rel(lp,l)}{q}'
                return f'{mm.group(1)}{name}={q}{a}{q}'
            l=getasset(a0) if (a0.startswith("http")) else None
            return f'{mm.group(1)}{name}={q}{rel(lp,l)}{q}' if l else f'{mm.group(1)}{name}={q}{a}{q}'
        t=re.sub(r"(<(\w+)\b[^>]*?\s)(href|src|poster|data-src)=([\"'])(.*?)\4",lambda mm:attr(type("M",(),{"group":lambda s,i:[mm.group(0),"<"+mm.group(2)+mm.group(1)[len(mm.group(2))+1:],mm.group(3),mm.group(4),mm.group(5)][i] if False else None})()) if False else None,t) if False else t
        # simpler explicit pass over tags
        def tagfix(mm):
            tagtxt=mm.group(0); name=mm.group(1)
            def one(am):
                attrn,q,val=am.group(1),am.group(2),am.group(3)
                if attrn.lower() not in ("href","src","poster","data-src"): return am.group(0)
                v=html.unescape(val).strip()
                if not v or v.startswith(("data:","mailto:","tel:","#","javascript:")): return am.group(0)
                a=re.sub(r"^https?://web\.archive\.org/web/\d+[a-z_]*/","",urllib.parse.urljoin(u,v)); a0=a.split("#")[0]; frag=("#"+a.split("#",1)[1]) if "#" in a else ""
                if name.lower()=="a":
                    if a0 in pages: new=rel(lp,pages[a0])+frag
                    elif doc_ok(a0) and getasset(a0): new=rel(lp,assets[a0])
                    else: new=a
                elif name.lower()=="iframe": new=a      # embedded players (YouTube etc.) stay as live embeds
                else:
                    if a0 in pages and name.lower()=="link": new=rel(lp,pages[a0])
                    elif a0.endswith("/") or re.search(r"/(feed|xmlrpc\.php|wp-json)",a0): new=a
                    else:
                        l=getasset(a0) if a0.startswith("http") else None
                        new=rel(lp,l) if l else a
                return f'{attrn}={q}{html.escape(new,quote=False)}{q}'
            tagtxt=re.sub(r'\b([\w-]+)=(["\'])(.*?)\2',one,tagtxt,flags=re.S)
            # srcset
            def ss(am):
                parts=[]
                for item in am.group(2).split(","):
                    bits=item.strip().split()
                    if not bits: continue
                    a=urllib.parse.urljoin(u,html.unescape(bits[0])); l=getasset(a) if a.startswith("http") else None
                    parts.append(" ".join([rel(lp,l) if l else a]+bits[1:]))
                return f'srcset={am.group(1)}{", ".join(parts)}{am.group(1)}'
            tagtxt=re.sub(r'srcset=(["\'])(.*?)\1',ss,tagtxt,flags=re.S)
            return tagtxt
        t=re.sub(r"<(a|img|link|source|video|audio|iframe|script)\b[^>]*>",tagfix,t,flags=re.I)
        # inline style url()
        def sty(mm):
            a=urllib.parse.urljoin(u,mm.group(2).strip()); l=getasset(a) if a.startswith("http") else None
            return mm.group(1)+(rel(lp,l) if l else mm.group(2))+mm.group(3)
        t=re.sub(r"(url\(\s*['\"]?)([^)'\"]+)(['\"]?\s*\))",sty,t)
        t=f"<!-- Archived copy. Original: {u} | {'Live site download 2026-12-15' if ts=='live' else 'Internet Archive snapshot '+ts} | {'JavaScript kept' if cfg.get('keepjs') else 'Scripts removed'}; stylesheets and images stored locally. -->\n"+t
        os.makedirs(os.path.dirname(dest),exist_ok=True); open(dest,"w",encoding="utf-8").write(t)
    open(os.path.join(root,"ARCHIVE-NOTE.txt"),"w").write(f"Archived copy of the {year} Neurodiversity at Work Research Workshop/Conference web site.\nSource: {"the live original site, downloaded on 2026-12-15" if ts=="live" else "Internet Archive (Wayback Machine) snapshot "+ts}.\nOriginal addresses:\n"+"\n".join(cfg["seeds"])+"\n\nPages saved:\n"+"\n".join(f"  {pages[u]}  <-  {u}" for u in pages)+"\n\nSupporting files saved: %d\nProblems:\n"%sum(1 for v in assets.values() if v)+"\n".join(log)+"\n")
    print(year,"pages",len(pages),"assets",sum(1 for v in assets.values() if v),"problems",len(log))
for y in only: main(y)
