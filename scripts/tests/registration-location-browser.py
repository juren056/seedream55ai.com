"""Admin registration geography on the isolated built Worker."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

country = os.environ['GEO_TEST_COUNTRY']
fixture = json.loads(Path('.artifacts/credit-geo-ui-session.json').read_text(encoding='utf-8'))
base = 'http://127.0.0.1:8955'
labels = {'IN':{'en':'India','zh':'印度','ja':'インド'},'US':{'en':'United States','zh':'美国','ja':'アメリカ合衆国'}}
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for locale in ['en','zh','ja']:
        context = browser.new_context(viewport={'width':1440,'height':1000}, extra_http_headers={'cf-ipcountry':country})
        context.add_cookies([c for c in fixture['cookies'] if c['value']])
        page=context.new_page()
        prefix='' if locale=='en' else '/'+locale
        page.goto(base+prefix+'/admin/users?userId='+fixture['userId'])
        page.wait_for_load_state('networkidle')
        cell=page.locator('[data-registration-location]')
        expect(cell).to_have_count(1)
        expect(cell).to_contain_text(labels[country][locale])
        expect(cell).to_contain_text('192.0.2.10')
        page.screenshot(path=f'.artifacts/registration-users-{country}-{locale}.png')
        page.goto(base+prefix+'/admin/generations')
        page.wait_for_load_state('networkidle')
        expect(page.locator('[data-registration-country]').first).to_contain_text(labels[country][locale])
        assert '192.0.2.10' not in page.locator('body').inner_text()
        for width in [1440,390]:
            page.set_viewport_size({'width':width,'height':950})
            page.locator('[data-registration-country]').first.scroll_into_view_if_needed()
            page.screenshot(path=f'.artifacts/registration-generations-{country}-{locale}-{width}.png')
        if locale == 'en':
            page.goto(base+'/admin/users?userId=legacy-acquisition')
            page.wait_for_load_state('networkidle')
            expect(page.locator('[data-registration-location]')).to_contain_text('Not recorded')
        context.close()
    browser.close()
print('PASS '+country+': admin user signup IP/country and generation username country in EN/ZH/JA; no raw IP on generation page.')
