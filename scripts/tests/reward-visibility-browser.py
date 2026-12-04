"""Local built-Worker fixtures; no production accounts or payments."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

country = os.environ['GEO_TEST_COUNTRY']
allowed = country != 'IN'
fixture = json.loads(Path('.artifacts/credit-geo-ui-session.json').read_text(encoding='utf-8'))
base = 'http://127.0.0.1:8955'
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for signed_in in [False, True]:
        for locale, width in [('en',1440),('zh',390),('ja',390)]:
            context = browser.new_context(viewport={'width':width,'height':900}, extra_http_headers={'cf-ipcountry':country})
            if signed_in:
                context.add_cookies([c for c in fixture['cookies'] if c['value']])
            page = context.new_page()
            page.goto(base+('' if locale=='en' else '/'+locale)+'/')
            page.wait_for_load_state('networkidle')
            entry = page.locator('[data-content-update="creator-rewards-entry"]')
            expect(entry).to_have_count(1 if allowed else 0)
            assert page.locator('body').evaluate('(e)=>e.scrollWidth<=innerWidth+1')
            page.screenshot(path=f'.artifacts/reward-ui-{country}-{locale}-{signed_in}.png')
            if signed_in:
                page.goto(base+('' if locale=='en' else '/'+locale)+'/settings/credits')
                page.wait_for_load_state('networkidle')
                expect(page.locator('.banana-account-reward-entry')).to_have_count(1 if allowed else 0)
                assert page.locator('a[href*="tickets"]').count() > 0, 'Ordinary support preserved'
            else:
                page.goto(base+('' if locale=='en' else '/'+locale)+'/sign-in')
                page.wait_for_load_state('networkidle')
                expect(page.locator('.auth-reward')).to_have_count(2 if allowed else 0)
            context.close()
    browser.close()
print('PASS '+country+': anonymous/authenticated EN/ZH/JA desktop/mobile reward visibility, login copy, account entry and support.')
