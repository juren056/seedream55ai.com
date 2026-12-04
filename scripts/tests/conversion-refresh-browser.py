import json,os
from pathlib import Path
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright,expect
out=Path('.artifacts/conversion-manual-refresh-20261122');base=os.environ.get('TEST_BASE','http://127.0.0.1:3198')
fixture=dict(id='fixture',email='buyer@example.test',createdAt='2026-11-20T01:00:00Z',source='google',method='google',country='KR',loginAt='2026-11-22T01:00:00Z',generationAt='2026-11-20T01:10:00Z',checkoutAt='2026-11-20T01:30:00Z',paidAt='2026-11-20T01:31:00Z',paymentStatus='paid',missingStep=None,paidPath='noGenerationRecorded',reached=[True]*4,actual=[True]*4)
other={**fixture,'id':'second','email':'second@example.test','paymentStatus':'failed'}
report=dict(purchaseCounts=[100,40,35,20],actualCounts=[100,45,40,25],generatedUsers=70,paths={'generatedBeforePaid':10,'noGenerationRecorded':12,'generatedAfterPaid':3,'missingPurchaseEvents':5},rowTotal=100,counts=[100,70,40,35,20],paidUsers=25,loginUsers=90,matureUsers=80,maturePaidUsers=20,total=100,rows=[fixture,other],previous={'total':90,'paidUsers':18},page=1,pages=5)
kinds=['signup','login','first_generation','purchase_click','checkout','failed','canceled','expired','paid','refunded']
events=[dict(id=str(i),userId='fixture',kind=k,reference='ORD-fixture' if i>=4 else '',occurredAt='2026-11-20T01:00:00Z',detail=json.dumps({'backfilled':i==0,'source':'server'})) for i,k in enumerate(kinds)]
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for theme in ['dark']:
  for width in [1440,390]:
   ctx=b.new_context(viewport={'width':width,'height':1000},reduced_motion='reduce');ctx.add_init_script("localStorage.setItem('banana21-theme-v2',"+json.dumps(theme)+")")
   requests=[];mode=['normal']
   def api(r):
    parsed=urlparse(r.request.url);path=parsed.path;q=parse_qs(parsed.query)
    if path=='/api/auth/get-session':r.fulfill(json={'user':{'id':'fixture','name':'Test administrator','email':'admin@example.test','emailVerified':True},'session':{'id':'fixture-session','userId':'fixture','expiresAt':'2099-01-01T00:00:00Z'}});return
    if path=='/api/admin/conversion':
     requests.append(q);assert r.request.method=='GET'
     if mode[0]=='error':r.fulfill(status=500,json={'code':1,'message':'Test unavailable'});return
     if 'userId' in q:data={'profile':{'email':other['email'] if q['userId']==['second'] else fixture['email']},'events':events,'total':len(events)}
     elif mode[0]=='empty':data={**report,'total':0,'counts':[0]*5,'purchaseCounts':[0]*4,'rows':[],'matureUsers':0,'maturePaidUsers':0}
     elif mode[0]=='zero':data={**report,'counts':[100,70,0,0,0],'purchaseCounts':[100,0,0,0]}
     else:data=report
    elif path=='/api/user/permissions':data={'isAdmin':True,'permissions':['*']}
    elif path=='/api/config/public':data={'google_one_tap_enabled':'false'}
    elif path=='/api/credits':data={'balance':150}
    else:data={'items':[],'total':0,'unread':0}
    r.fulfill(json={'code':0,'data':data})
   ctx.route('**/api/**',api);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.clock.install()
   page.goto(base+'/zh/admin/conversion',wait_until='networkidle')
   expect(page.locator('.conversion-metrics')).to_be_visible()
   before=len(requests)
   page.clock.fast_forward(180000)
   page.wait_for_load_state('networkidle')
   assert len(requests)==before, ('unexpected timer read', requests)
   page.evaluate("window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online'))")
   ctx.set_offline(True);ctx.set_offline(False)
   page.wait_for_load_state('networkidle')
   assert len(requests)==before, 'focus/reconnect caused a read'
   page.locator('.conversion-workspace > header button').first.click()
   page.wait_for_load_state('networkidle')
   assert len(requests)==before+1, ('manual refresh must read once',before,len(requests))
   before=len(requests)
   page.reload(wait_until='networkidle')
   assert len(requests)>before, 'page reload must fetch fresh data'
   assert not page.evaluate('document.documentElement.scrollWidth>innerWidth'), 'page overflow'
   page.screenshot(path=str(out/f'manual-refresh-{width}.png'),full_page=True)
   page.locator('.conversion-user-open').first.click();page.wait_for_load_state('networkidle')
   before=len(requests)
   page.clock.fast_forward(180000);page.wait_for_load_state('networkidle')
   assert len(requests)==before, 'timeline polled'
   page.locator('.conversion-timeline > header button').click();page.wait_for_load_state('networkidle')
   assert len(requests)==before+1, 'timeline manual refresh must fetch once'
   assert not errors,errors
   ctx.close()
   print('PASS no polling/focus/reconnect, manual refresh, reload, timeline, responsive',width,flush=True)
 b.close()
