from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import argparse,json,time,urllib.request

parser=argparse.ArgumentParser()
parser.add_argument('--round',default='round1')
args=parser.parse_args()
out=Path(__file__).resolve().parent/args.round
out.mkdir(parents=True,exist_ok=True)
url='http://localhost:3000'
for attempt in range(6):
    try:
        with urllib.request.urlopen(url,timeout=180) as response:
            if response.status==200: break
    except Exception:
        if attempt==5: raise
        time.sleep(5)
print('Local server responded. Capturing '+args.round,flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    captures=[]
    for width,height in [(1440,900),(390,844),(768,1024),(1920,1080),(320,844)]:
        context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1,reduced_motion='reduce',color_scheme='dark')
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(url,wait_until='networkidle',timeout=180000)
        page.locator('.seedream-page h1').wait_for(timeout=120000)
        page.locator('#inspiration').scroll_into_view_if_needed()
        page.wait_for_function("document.querySelectorAll('.homepage-showcase__card img').length >= 5",timeout=90000)
        # Decode images, including lazy feature rows, before their visual comparison.
        for id in ['features','use-cases','how-it-works','pricing','faq']:
            page.locator('#'+id).scroll_into_view_if_needed()
            page.wait_for_timeout(120)
        page.evaluate("async()=>{document.images.forEach?.(()=>{});[...document.images].forEach(i=>i.loading='eager');await document.fonts.ready;await Promise.race([Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,10000))]);window.scrollTo(0,0)}")
        page.wait_for_timeout(400)
        target=out/f'homepage-{width}.png'
        page.screenshot(path=str(target),full_page=True,animations='disabled')
        metrics=page.evaluate("""()=>({width:innerWidth,height:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,h1:document.querySelector('h1')?.textContent,sections:Object.fromEntries(['tool-generator','inspiration','features','use-cases','how-it-works','pricing','faq'].map(id=>{let e=document.getElementById(id),r=e.getBoundingClientRect();return[id,{x:r.x,y:r.y+scrollY,width:r.width,height:r.height}]})),brokenImages:[...document.images].filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.src)})""")
        metrics['errors']=errors
        captures.append(metrics)
        print(json.dumps({'viewport':width,'height':metrics['height'],'scrollWidth':metrics['scrollWidth'],'errors':errors,'brokenImages':len(metrics['brokenImages'])}),flush=True)
        if width==1440:
            im=Image.open(target)
            for id,box in metrics['sections'].items():
                top=max(0,int(box['y'])-8)
                bottom=min(im.height,int(box['y']+box['height'])+8)
                im.crop((0,top,im.width,bottom)).save(out/f'section-{id}.png')
            im.crop((0,0,1440,min(im.height,900))).save(out/'first-viewport.png')
        context.close()
    browser.close()
(out/'metrics.json').write_text(json.dumps(captures,indent=2),encoding='utf-8')
