"""Isolated built Worker UI acceptance; fixture is local-only."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

fixture = json.loads(Path('.artifacts/acquisition-preview-session.json').read_text(encoding='utf-8'))
base = fixture['base']
assert base == 'http://127.0.0.1:8953'
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for locale, label in [('en','Acquisition details'),('zh','来源详情'),('ja','流入元の詳細')]:
        context = browser.new_context(viewport={'width':1440,'height':1000})
        context.add_cookies([c for c in fixture['fixtures']['en']['cookies'] if c['value']])
        page = context.new_page()
        page.goto(base + ('' if locale=='en' else '/'+locale) + '/admin/users')
        page.wait_for_load_state('networkidle')
        page.locator('#acquisition-source').fill('x')
        page.locator('#acquisition-channel').click()
        page.get_by_role('option',name={'en':'Social media','zh':'社交媒体','ja':'ソーシャルメディア'}[locale],exact=True).click()
        page.locator('#acquisition-campaign').fill('=ACQUISITION_FIXTURE')
        page.wait_for_timeout(750)
        expect(page.get_by_role('button',name=label,exact=True)).to_have_count(1)
        page.get_by_role('button',name=label,exact=True).click()
        dialog = page.get_by_role('dialog')
        expect(dialog).to_be_visible()
        expect(dialog).to_contain_text('google')
        expect(dialog).to_contain_text('/sign-up')
        for width in [1440,768,390]:
            page.set_viewport_size({'width':width,'height':900})
            page.wait_for_timeout(150)
            box = dialog.bounding_box()
            assert box['x']>=0 and box['x']+box['width'] <= width+1
            assert dialog.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
            page.screenshot(path=f'.artifacts/acquisition-{locale}-{width}.png')
        context.close()
    context = browser.new_context()
    page = context.new_page()
    page.goto(base+'/pricing?utm_source=x&utm_medium=social&utm_campaign=browser-test&token=private',referer='https://www.google.com/')
    page.wait_for_load_state('networkidle')
    page.wait_for_function("document.readyState==='complete'")
    page.wait_for_timeout(750)
    cookies = context.cookies()
    acquisition = next(c for c in cookies if c['name']=='seedream_acquisition_v1')
    assert acquisition['httpOnly'] and acquisition['sameSite']=='Lax'
    assert 'seedream_acquisition_v1' not in page.evaluate('document.cookie')
    context.close()
    browser.close()
print('PASS: admin details/filter UI in EN/ZH/JA at 1440/768/390, bounded dialog, actual public capture and HttpOnly cookie.')
