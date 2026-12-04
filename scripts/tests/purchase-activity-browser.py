import json,time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
out=Path('.artifacts/purchase-activity-live');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch()
 for lang,width in [('en',1440),('zh',390),('ja',320)]:
  c=b.new_context(viewport={'width':width,'height':900},reduced_motion='reduce')
  page=c.new_page()
  def api(route):
   url=route.request.url
   if '/purchase-activity' in url:
    route.fulfill(json={'code':0,'data':[{'key':'demo-one','name':'Et**','product':'Creator','period':'month','paidAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-180))}]})
   elif '/auth/' in url: route.fulfill(status=200,body='null',content_type='application/json')
   elif '/payment/products' in url: route.fulfill(json={'code':0,'data':[]})
   else: route.fulfill(json={'code':0,'data':{}})
  page.route('**/api/**',api)
  page.goto('http://127.0.0.1:3107'+('' if lang=='en' else '/'+lang)+'/pricing',wait_until='networkidle',timeout=120000)
  toast=page.locator('.purchase-receipt')
  expect(toast).to_be_visible(timeout=25000)
  box=toast.bounding_box();assert box['x']>=0 and box['x']+box['width']<=width
  assert box['height']<=80,box
  expect(toast.locator('.purchase-receipt-name')).to_have_text('Et**')
  toast.screenshot(path=str(out/f'{lang}-{width}.png'))
  if lang=='en':
   toast.hover();page.wait_for_timeout(8000);expect(toast).to_be_visible()
   page.evaluate("document.body.insertAdjacentHTML('beforeend','<div role=\"dialog\" id=\"test-modal\" style=\"position:fixed;inset:0;z-index:999\">Test dialog</div>')")
   expect(toast).not_to_be_visible(timeout=1500)
   page.evaluate("document.getElementById('test-modal').remove()")
   expect(toast).to_be_visible(timeout=1500)
  toast.locator('button').click();expect(toast).not_to_be_visible()
  page.reload(wait_until='networkidle');page.wait_for_timeout(13000);expect(toast).not_to_be_visible()
  c.close()
 # Empty feed never fabricates activity.
 c=b.new_context();page=c.new_page();page.route('**/api/**',lambda r:r.fulfill(json={'code':0,'data':[]}))
 page.goto('http://127.0.0.1:3107/pricing',wait_until='networkidle');page.wait_for_timeout(13000)
 expect(page.locator('.purchase-receipt')).to_have_count(0)
 b.close()
print('PASS responsive EN/ZH/JA, name, hover pause, dialog suppression, persisted dismissal and empty feed')
