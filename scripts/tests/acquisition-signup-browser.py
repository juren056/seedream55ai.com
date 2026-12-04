import json, time
from pathlib import Path
from playwright.sync_api import sync_playwright
f=json.loads(Path('.artifacts/acquisition-preview-session.json').read_text(encoding='utf-8'))
base=f['base']
assert base=='http://127.0.0.1:8953'
with sync_playwright() as p:
    b=p.chromium.launch(headless=True)
    c=b.new_context()
    page=c.new_page()
    page.goto(base+'/sign-up?utm_source=browser&utm_medium=email&utm_campaign=ui-signup')
    page.wait_for_load_state('networkidle')
    email='browser-'+str(int(time.time()))+'@example.test'
    page.locator('input[name=name]').fill('Browser fixture')
    page.locator('input[name=email]').fill(email)
    page.locator('input[name=password]').fill('Local-Fixture-Only-1234!')
    with page.expect_response(lambda r:'/api/auth/sign-up/email' in r.url) as info:
        page.get_by_role('button',name='Sign Up',exact=True).click()
    if info.value.status==429:
        page.wait_for_timeout(31000)
        with page.expect_response(lambda r:'/api/auth/sign-up/email' in r.url) as info:
            page.get_by_role('button',name='Sign Up',exact=True).click()
    assert info.value.status==200,info.value.status
    admin='; '.join(x['name']+'='+x['value'] for x in f['fixtures']['en']['cookies'] if x['value'])
    row=c.request.get(base+'/api/admin/users',params={'search':email},headers={'cookie':admin}).json()['data']['items'][0]
    assert row['acquisition']['last']['source']=='browser'
    assert row['acquisition']['signupMethod']=='email'
    assert not any(x['name']=='seedream_acquisition_v1' for x in c.cookies())
    b.close()
print('PASS: actual signup form and better-auth client hooks persist source and clear consumed cookie.')
