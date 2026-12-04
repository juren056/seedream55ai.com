import json,re,sys
sys.stdout.reconfigure(encoding='utf-8')
from pathlib import Path
from collections import Counter,defaultdict
from urllib.parse import urlsplit
root=Path(__file__).parent
c=json.loads((root/'crawl.json').read_text(encoding='utf-8'))
pages=c['pages']; by={x['url']:x for x in pages}; sm=set(c['sitemap_urls'])
eligible=[x for x in pages if x.get('status')==200 and not any('noindex' in r.lower() for r in x.get('robots',[])) and 'noindex' not in x.get('headers',{}).get('x-robots-tag','').lower()]
eligible=list({x.get('final_url',x['url']):x for x in reversed(eligible)}.values())
def dup(key):
    d=defaultdict(list)
    for x in eligible:
        for v in x.get(key,[]): d[v].append(x['url'])
    return {k:v for k,v in d.items() if len(v)>1}
def walk(v):
    if isinstance(v,dict):
        yield v
        for x in v.values(): yield from walk(x)
    elif isinstance(v,list):
        for x in v: yield from walk(x)
types=Counter(); missing_rating=[]; article=[]; schema_bad=[]
for p in pages:
    for s in p.get('schema',[]):
        for obj in walk(s):
            t=obj.get('@type',[]); t=[t] if isinstance(t,str) else t
            types.update(t)
            if any(z in t for z in ('SoftwareApplication','WebApplication','MobileApplication')) and not obj.get('aggregateRating') and not obj.get('review'): missing_rating.append(p['url'])
            if any(x in t for x in ('Article','BlogPosting','NewsArticle')):
                article.append({'url':p['url'],'type':t,'author':obj.get('author'),'datePublished':obj.get('datePublished'),'dateModified':obj.get('dateModified'),'image':obj.get('image')})
    if p.get('schema_errors'): schema_bad.append(p['url'])
hf=[]
for p in eligible:
    canonical=(p.get('canonical') or [p['url']])[0]
    for alt in p.get('hreflang',[]):
        target=by.get(alt['href'])
        if target and not any(x['href']==canonical for x in target.get('hreflang',[])):
            hf.append({'url':p['url'],'target':alt['href'],'issue':'missing return canonical'})
        if target and target.get('status')!=200: hf.append({'url':p['url'],'target':alt['href'],'issue':'non200'})
inlinks=defaultdict(list)
for p in pages:
    for u in p.get('links',[]):
        if u!=p['url']: inlinks[u].append(p['url'])
out={'crawled':len(pages),'remaining':c['remaining'],'sitemap_total':len(sm),'sitemap_fetched':sum(x['url'] in sm for x in pages),'status':dict(Counter(str(x.get('status')) for x in pages)),
'eligible_count':len(eligible),'sitemap_errors':[{'url':x['url'],'status':x.get('status'),'robots':x.get('robots'),'canonical':x.get('canonical')} for x in pages if x['url'] in sm and (x.get('status')!=200 or any('noindex' in r.lower() for r in x.get('robots',[])) or (x.get('canonical') and x['canonical'][0]!=x.get('final_url')))],
'title_missing':[x['url'] for x in eligible if not x.get('title')],'description_missing':[x['url'] for x in eligible if not x.get('desc')],'h1_anomalies':[{'url':x['url'],'h1':x.get('h1')} for x in eligible if len(x.get('h1',[]))!=1],
'canonical_anomalies':[{'url':x['url'],'canonical':x.get('canonical')} for x in eligible if len(x.get('canonical',[]))!=1 or x['canonical'][0]!=x.get('final_url')],
'duplicate_titles':dup('title'),'duplicate_descriptions':dup('desc'),'hreflang_issues':hf,'schema_types':dict(types),'schema_invalid_json':schema_bad,'software_no_rating':missing_rating,'article_schema':article,
'missing_alt':[{'url':x['url'],'count':sum(i.get('alt') is None for i in x.get('images',[]))} for x in eligible if any(i.get('alt') is None for i in x.get('images',[]))],
'non200':[{'url':x['url'],'status':x.get('status'),'error':x.get('error')} for x in pages if x.get('status')!=200],
'not_in_sitemap':[x['url'] for x in eligible if x['url'] not in sm],
'sitemap_without_observed_inlinks':sorted(sm-set(inlinks)),
'broken_internal_links':[{'url':x['url'],'status':x.get('status'),'sources':inlinks.get(x['url'],[])} for x in pages if x.get('status') in (404,410,500,502,503) and inlinks.get(x['url'])],
'locale_mismatch':[{'url':x['url'],'lang':x.get('lang'),'title':x.get('title'),'h1':x.get('h1')} for x in eligible if not re.match(r'^/(zh|ja)(/|$)',urlsplit(x['url']).path) and re.search('[\u4e00-\u9fff]',str(x.get('title')))]}
(root/'crawl-summary.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in out.items() if k not in ('article_schema','software_no_rating','not_in_sitemap')},ensure_ascii=False,indent=2))
