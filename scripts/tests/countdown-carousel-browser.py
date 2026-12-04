"""Built Worker visual/behavior acceptance. Local fixture account only."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:8955'
f=json.loads(Path('.artifacts/credit-geo-ui-session.json').read_text(encoding='utf-8'))
catalog=json.loads(Path('public/data/homepage-showcase-v1.json').read_text(encoding='utf-8'))
catalog['data']['items']=catalog['data']['items'][:3]
catalog['data']['total']=3
with sync_playwright() as p:
 b=p.chromium.launch()
 for locale,width,theme in [('en',1440,'dark'),('zh',390,'dark'),('ja',768,'light')]:
  c=b.new_context(viewport={'width':width,'height':1000},extra_http_headers={'cf-ipcountry':'US'})
  c.add_init_script('localStorage.setItem("theme",'+json.dumps(theme)+')')
  c.add_cookies([x for x in f['cookies'] if x['value']])
  page=c.new_page();page.goto(base+('' if locale=='en' else '/'+locale)+'/pricing');page.wait_for_load_state('networkidle')
  box=page.locator('[data-membership-countdown]');expect(box).to_be_visible();box.scroll_into_view_if_needed()
  expect(box.locator('.membership-deadline__digits strong')).to_have_count(3)
  first=box.locator('[role="timer"]').get_attribute('aria-label');page.wait_for_timeout(2100)
  assert first != box.locator('[role="timer"]').get_attribute('aria-label'), 'Real countdown should decrease'
  assert page.locator('body').evaluate('(e)=>e.scrollWidth <= innerWidth+1')
  page.screenshot(path=f'.artifacts/countdown-{locale}-{width}-{theme}.png')
  c.close()
 c=b.new_context(viewport={'width':1440,'height':1000},extra_http_headers={'cf-ipcountry':'US'})
 c.add_cookies([x for x in f['cookies'] if x['value']]);c.route('**/data/homepage-showcase-v1.json*',lambda r:r.fulfill(json=catalog))
 page=c.new_page();page.goto(base);page.wait_for_load_state('networkidle')
 section=page.locator('.homepage-showcase');section.scroll_into_view_if_needed();page.wait_for_timeout(2500)
 controls=section.locator('.homepage-showcase__controls button');controls.nth(1).scroll_into_view_if_needed();page.wait_for_timeout(1200)
 if page.get_by_role('dialog').count():
  page.keyboard.press('Escape');page.wait_for_timeout(300)
 expect(page.get_by_role('dialog')).to_have_count(0)
 controls.nth(1).focus();controls.nth(1).press('Enter');page.wait_for_timeout(950)
 for step in range(16):
  page.evaluate("window.__retained = [...document.querySelectorAll('.homepage-showcase__track img')]")
  controls.nth(2).focus();controls.nth(2).press('Enter');page.wait_for_timeout(900)
  result=page.evaluate("({total:window.__retained.length, retained:window.__retained.filter(n=>n.isConnected).length, animations:[...document.querySelectorAll('.homepage-showcase [data-ready] img')].map(n=>getComputedStyle(n).animationName)})")
  assert result['retained'] >= result['total']-1, result
  assert all(name=='none' for name in result['animations']), result
 page.screenshot(path='.artifacts/carousel-stable-desktop.png')
 page.set_viewport_size({'width':390,'height':900});section.scroll_into_view_if_needed();page.screenshot(path='.artifacts/carousel-stable-mobile.png')
 c.close();b.close()
print('PASS countdown EN/ZH/JA responsive/light-dark + real ticking; 16 carousel moves through wrap preserve all but outgoing DOM image and never replay fade.')
