import json, sys, time, subprocess, re, threading
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urldefrag
from concurrent.futures import ThreadPoolExecutor, as_completed
import xml.etree.ElementTree as ET

ROOT=Path(__file__).parent
RUNTIME='C:/Users/lenovo/.codex/skill-packages/claude-seo/468ed5b0d9e3249394783710e54abb02837e326b/scripts/runtime.py'
BASE='https://seedream55ai.com'
def load(p): return json.loads(p.read_text(encoding='utf-8-sig'))
def save(p,d):
    t=p.with_suffix('.tmp'); t.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8'); t.replace(p)
def norm(u,base=BASE):
    u=urldefrag(urljoin(base,u))[0]; p=urlsplit(u)
    if p.scheme not in ('http','https') or p.hostname not in ('seedream55ai.com','www.seedream55ai.com'): return None
    if p.query: return None
    if re.search(r'\.(?:png|jpg|jpeg|webp|svg|ico|gif|mp4|webm|css|js|json|xml|txt|md|pdf|zip|woff2?)$',p.path,re.I): return None
    return u
def allowed(u):
    return not re.match(r'^/(?:zh/|ja/)?(?:admin|settings|api/)',urlsplit(u).path)
class Parse(HTMLParser):
    def __init__(self,base):
        super().__init__(); self.base=base; self.title=[]; self.h1=[]; self.headings=[]; self.desc=[]; self.canonical=[]; self.robots=[]; self.hreflang=[]; self.links=set(); self.images=[]; self.schema=[]; self.schema_errors=[]; self.text=[]; self.capture=None; self.buf=[]; self.ignore=0; self.script=False; self.sb=[]; self.lang=''; self.microdata=0
    def handle_starttag(self,t,a):
        d=dict(a)
        if t=='html': self.lang=d.get('lang','')
        if 'itemscope' in d: self.microdata+=1
        if t=='meta':
            n=d.get('name','').lower()
            if n=='description': self.desc.append(d.get('content',''))
            if n in ('robots','googlebot'): self.robots.append(d.get('content',''))
        if t=='link':
            if d.get('rel')=='canonical': self.canonical.append(d.get('href',''))
            if d.get('hreflang'): self.hreflang.append({'lang':d['hreflang'],'href':d.get('href','')})
        if t=='a' and d.get('href'):
            u=norm(d['href'],self.base)
            if u: self.links.add(u)
        if t=='img': self.images.append({k:d.get(k) for k in ('src','alt','width','height','loading','srcset')})
        if t in ('title','h1','h2','h3'): self.capture=t; self.buf=[]
        if t in ('script','style'): self.ignore+=1
        if t=='script' and d.get('type')=='application/ld+json': self.script=True; self.sb=[]
    def handle_endtag(self,t):
        if t==self.capture:
            v=' '.join(''.join(self.buf).split())
            if t=='title': self.title.append(v)
            elif t=='h1': self.h1.append(v)
            self.headings.append({'tag':t,'text':v}); self.capture=None
        if t=='script' and self.script:
            try: self.schema.append(json.loads(''.join(self.sb)))
            except Exception as e: self.schema_errors.append(str(e))
            self.script=False
        if t in ('script','style'): self.ignore=max(0,self.ignore-1)
    def handle_data(self,d):
        if self.capture: self.buf.append(d)
        if self.script: self.sb.append(d)
        if not self.ignore: self.text.append(d)
    def result(self):
        return {k:getattr(self,k) for k in ('title','h1','headings','desc','canonical','robots','hreflang','images','schema','schema_errors','lang','microdata')} | {'links':sorted(self.links),'text':' '.join(' '.join(self.text).split())}
lock=threading.Lock(); last=0
def fetch(u):
    global last
    original=u; chain=[]
    for hop in range(4):
        with lock:
            time.sleep(max(0,1-(time.monotonic()-last))); last=time.monotonic()
        cmd=[sys.executable,RUNTIME,'run','fetch_page.py',u,'--json','--no-redirects','--timeout','30','--max-time','35']
        try:
            p=subprocess.run(cmd,capture_output=True,text=True,encoding='utf-8',timeout=45)
            j=json.loads(p.stdout)
        except Exception as e: return {'url':original,'error':str(e),'redirects':chain}
        h={k.lower():v for k,v in j.get('headers',{}).items()}; status=j.get('status_code')
        if status in (301,302,303,307,308) and h.get('location'):
            v=urljoin(u,h['location']); chain.append({'url':u,'status':status,'location':v})
            if hop==3 or not allowed(v): break
            u=v; continue
        break
    html=j.get('content') or ''; parser=Parse(u)
    try: parser.feed(html)
    except Exception: pass
    return {'url':original,'final_url':u,'status':status,'redirects':chain,'headers':h,'bytes':j.get('content_bytes',len(html.encode())),'error':j.get('error'),**parser.result()}
xml=load(ROOT/'evidence/sitemap-raw.json')['content']
sitemap=[e.text for e in ET.fromstring(xml).findall('{*}url/{*}loc')]
queue=list(dict.fromkeys([BASE+'/',BASE+'/zh',BASE+'/ja']+sitemap)); seen=set(); rows=[]; blocked=[]
while queue and len(seen)<500:
    batch=[]
    while queue and len(batch)<5 and len(seen)<500:
        u=queue.pop(0)
        if u in seen: continue
        seen.add(u)
        if not allowed(u): blocked.append(u); continue
        batch.append(u)
    with ThreadPoolExecutor(max_workers=5) as ex:
        for f in as_completed([ex.submit(fetch,u) for u in batch]):
            r=f.result(); rows.append(r)
            queue.extend(u for u in r.get('links',[]) if u not in seen and u not in queue)
    save(ROOT/'crawl.json',{'date':'2026-11-21','limit':500,'respect_robots':True,'request_interval_seconds':1,'max_concurrency':5,'max_redirects':3,'sitemap_urls':sitemap,'pages':rows,'blocked':blocked,'remaining':len(queue)})
    print(f'{len(rows)} pages; queued {len(queue)}',flush=True)
print('DONE',flush=True)
