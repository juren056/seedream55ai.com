"""Browser regression for cached welcome-credit copy during pricing hydration.

Requires Python Playwright and a running local Worker preview. Only the public
configuration response is mocked in this browser; no rewards are granted and no
payment/generation request is submitted. Optional PRICING_HYDRATION_BASE_URL
selects the preview origin.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import socket,time,json,os
root=Path(__file__).resolve().parents[1]
os.chdir(root)
base=os.environ.get("PRICING_HYDRATION_BASE_URL","http://127.0.0.1:8787").rstrip("/")
if base=="http://127.0.0.1:8787":
 for n in range(30):
  try:
   with socket.create_connection(('127.0.0.1',8787),timeout=1):break
  except OSError:time.sleep(1)
 else:raise SystemExit('Start the local Worker preview at port 8787 before running this test.')
fixture=json.dumps({'code':0,'data':{'initial_credits_enabled':'true','initial_credits_amount':'10','initial_credits_valid_days':'30'}})
reports=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--disable-gpu'])
 for locale,width in [('en',1440),('zh',390)]:
  c=b.new_context(viewport={'width':width,'height':1000},reduced_motion='reduce');c.route('**/api/config/public',lambda r:r.fulfill(status=200,content_type='application/json',body=fixture));page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));prefix='/zh' if locale=='zh' else ''
  for route in ['/pricing','/sign-in','/pricing','/pricing']:
   page.goto(base+prefix+route,wait_until='networkidle',timeout=120000)
   if route=='/pricing':
    template=json.loads(Path(f'messages/{locale}.json').read_text(encoding='utf-8'))['landing.pricing.signup_reward'];expected=template.replace('{amount}','10').replace('{days}','30');page.get_by_text(expected,exact=False).wait_for(timeout=10000)
  assert not errors,errors;reports.append({'locale':locale,'width':width,'immediateConfig':True,'repeatedPricingHydration':'passed','errors':errors});c.close()
 b.close()
Path('.artifacts').mkdir(exist_ok=True)
Path('.artifacts/pricing-hydration-regression.json').write_text(json.dumps(reports,indent=2),encoding='utf-8');print(json.dumps(reports))
