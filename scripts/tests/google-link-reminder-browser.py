"""Google linking reminder: real password login plus mocked OAuth failure/completion UI."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:8955'
with sync_playwright() as p:
 b=p.chromium.launch()
 c=b.new_context(viewport={'width':1440,'height':1000},extra_http_headers={'cf-ipcountry':'US'})
 page=c.new_page();page.goto(base+'/sign-in?callbackUrl=%2Fsettings%2Fnotifications')
 page.wait_for_load_state('networkidle')
 if not page.locator('input[name="password"]').is_visible():
  page.get_by_role('button',name='Show other options').click()
 form=page.locator('form').filter(has=page.locator('input[name="password"]'))
 form.locator('input[type="email"]').fill('fixture-en@example.test')
 form.locator('input[name="password"]').fill('Local-Fixture-Only-1234!')
 form.locator('button[type="submit"]').click()
 prompt=page.locator('[data-google-link-prompt]')
 expect(prompt).to_be_visible(timeout=45000)
 page.screenshot(path='.artifacts/google-link-prompt-desktop.png')
 prompt.get_by_role('button',name='Skip for now').click()
 expect(prompt).not_to_be_visible()
 page.goto(base+'/settings/notifications');expect(page.locator('[data-google-link-reminder]')).to_be_visible()
 page.reload();expect(page.locator('[data-google-link-reminder]')).to_be_visible();expect(prompt).not_to_be_visible()
 cookies=c.cookies()
 c.close()
 for lang,width in [('en',1440),('zh',390),('ja',768)]:
  c=b.new_context(viewport={'width':width,'height':950},extra_http_headers={'cf-ipcountry':'US'})
  c.add_cookies(cookies)
  if lang=='ja': c.add_init_script('localStorage.setItem("banana21-theme-v2","light")')
  page=c.new_page();page.goto(base+('' if lang=='en' else '/'+lang)+'/settings/notifications')
  card=page.locator('[data-google-link-reminder]');expect(card).to_be_visible()
  expect(page.locator('[data-google-link-prompt]')).not_to_be_visible()
  assert page.locator('body').evaluate('(e)=>e.scrollWidth <= innerWidth+1')
  page.screenshot(path=f'.artifacts/google-link-notice-{lang}-{width}.png')
  if lang=='en':
   requests=[]
   def failure(route):
    requests.append(route.request.post_data_json)
    route.fulfill(status=400,json={'code':'FIXTURE_FAILURE','message':'Local fixture failure'})
   page.route('**/api/auth/link-social',failure)
   card.locator('[data-google-link-action]').click()
   expect(card.get_by_role('alert')).to_be_visible()
   assert requests[0]['provider']=='google'
   assert requests[0]['callbackURL'].startswith(base+'/settings/profile?')
   expect(card).to_be_visible()
   page.route('**/api/user/login-methods',lambda r:r.fulfill(json={'code':0,'data':{'providers':['credential','google'],'googleLinkPending':False}}))
   page.reload();page.wait_for_load_state('networkidle');expect(card).not_to_be_visible()
  c.close()
 b.close()
print('PASS real password login popup, skip, reload/new-context persistence, EN/ZH/JA responsive, OAuth link failure and simulated completion removal')
