from pathlib import Path
from playwright.sync_api import sync_playwright
import json,secrets,time

out=Path(__file__).resolve().parent
base='http://localhost:3000'
report={}
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    context=browser.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
    page=context.new_page()
    errors=[]
    generation_posts=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:generation_posts.append(r.url) if r.method=='POST' and ('/api/studio/run' in r.url or '/api/studio/preflight' in r.url) else None)
    page.goto(base,wait_until='networkidle')
    assert page.locator('h1').count()==1
    assert 'Seedream 5.5' in page.title()
    assert page.locator('.banana-generator--seedream').count()==1
    assert page.locator('.banana-generator__form textarea').count()==1
    assert page.locator('.banana-generator__panel').evaluate('(e)=>getComputedStyle(e).display')=='block'
    assert page.locator('.banana-generator__preview').bounding_box()['y'] > page.locator('.banana-generator__form').bounding_box()['y']
    assert page.locator('.sd-feature').count()==4
    assert page.locator('.sd-use-case').count()==6
    assert page.locator('.sd-step').count()==4
    assert page.locator('.sd-faq-item').count()==6
    assert page.locator('.sd-plan').count()==4
    assert page.locator('.sd-pack').count()==4
    assert page.locator('.sd-plan button:disabled').count()==3
    assert page.locator('.sd-pack:disabled').count()==4
    assert page.locator('a[href="/pricing"]').count()>0
    for filename in ['favicon.ico','favicon-32x32.png','apple-touch-icon.png','brand/seedream55-mark.png']:
        response=context.request.get(base+'/'+filename)
        assert response.status==200 and response.headers.get('content-type','').startswith('image/'),filename
    report['structure_and_icon_mime']='passed'
    page.locator('.sd-feature-cta').first.click()
    assert len(page.locator('.banana-generator__form textarea').input_value())>50
    model=page.locator('.banana-generator__model').first
    assert 'Seedream 5.0 Pro' in model.inner_text()
    model.click()
    assert model.get_attribute('aria-expanded')=='true'
    model.click()
    advanced=page.locator('.seedream-generator__advanced')
    advanced.locator(':scope > summary').click()
    tabs=advanced.locator('[role="tab"]')
    assert tabs.count()==2
    tabs.nth(1).click()
    assert page.locator('input[type="file"]').count()>0
    tabs.nth(0).click()
    advanced.locator(':scope > summary').click()
    page.locator('#inspiration').scroll_into_view_if_needed()
    spotlight=page.locator('.homepage-showcase__card.is-spotlight').first
    spotlight.wait_for()
    original_title=spotlight.text_content()
    controls=page.locator('.homepage-showcase__controls button')
    assert controls.count()==3
    controls.nth(1).click()
    assert controls.nth(1).get_attribute('aria-pressed')=='true'
    controls.nth(2).click()
    page.wait_for_function("text=>document.querySelector('.homepage-showcase__card.is-spotlight')?.textContent!==text",arg=original_title,timeout=5000)
    spotlight=page.locator('.homepage-showcase__card.is-spotlight').first
    spotlight.locator('button').click()
    dialog=page.locator('[role="dialog"]')
    dialog.wait_for()
    dialog.get_by_role('button',name='Use this prompt',exact=True).click()
    page.wait_for_function("document.querySelector('[role=dialog]')===null")
    assert len(page.locator('.banana-generator__form textarea').input_value())>50
    assert not generation_posts,generation_posts
    report['example_and_full_library_prefill_without_generation']='passed'
    page.set_viewport_size({'width':390,'height':844})
    for control in page.locator('.sd-header__actions button:visible, .sd-menu-toggle').all():
        box=control.bounding_box()
        assert box and box['x']>=0 and box['x']+box['width']<=391,box
    page.get_by_role('button',name='Open menu',exact=True).click()
    assert page.locator('#sd-mobile-nav').get_by_role('link',name='Sign in',exact=True).is_visible()
    assert page.locator('#sd-mobile-nav').get_by_role('link',name='Get Started',exact=True).is_visible()
    page.get_by_role('button',name='Close menu',exact=True).click()
    page.set_viewport_size({'width':1440,'height':900})
    catalog=context.request.get(base+'/data/homepage-showcase-v1.json').json()
    catalog=catalog.get('data',catalog)
    assert len(catalog['items'])==1488
    report['prompt_catalog_items']=len(catalog['items'])
    assert page.locator('.homepage-showcase__image img').evaluate_all('(images)=>images.every(e=>e.getBoundingClientRect().height<=e.parentElement.getBoundingClientRect().height+1)')
    report['carousel_images_fit_fixed_frames']='passed'

    api=context.request
    models=api.get(base+'/api/studio/models').json()['data']
    assert any(m['id']=='seedream-5-pro' for m in models)
    assert not any('5.5' in m['id'] for m in models)
    assert not any(m['configured'] for m in models),'Local QA must not call configured paid providers'
    report['models']=[{'id':m['id'],'configured':m['configured'],'enabled':m['enabled']} for m in models]
    products=api.get(base+'/api/payment/products').json()['data']
    report['server_prices']=[{k:item[k] for k in ['productId','priceInCents','credits'] if k in item} for item in products]
    starter=next(item for item in products if item['productId']=='starter_monthly')
    assert starter['priceInCents']==799 and starter['credits']==400
    config=api.get(base+'/api/config/public').json()['data']
    assert config.get('stripe_ready') not in [True,'true']
    report['stripe_ready']=False
    email='seedream-qa-'+str(int(time.time()))+'@local.invalid'
    signup=api.post(base+'/api/auth/sign-up/email',data={'name':'Seedream Local QA','email':email,'password':secrets.token_urlsafe(24)},headers={'Origin':base})
    assert signup.ok,'Local QA signup rejected: '+str(signup.status)
    session=api.get(base+'/api/auth/get-session').json()
    assert session and session.get('user')
    before=api.get(base+'/api/credits').json()['data']['balance']
    before_history=api.get(base+'/api/images?limit=8').json()['data']['items']
    preflight=api.post(base+'/api/studio/preflight',data={'model':'seedream-5-pro','operation':'generate','prompt':'Local QA image creation preflight, no paid provider connected.','size':'square_hd','outputCount':1},headers={'Origin':base}).json()
    assert preflight.get('code')!=0
    planned=api.post(base+'/api/payment/checkout',data={'product_id':'seedream_preview_pro','payment_provider':'stripe','price':1},headers={'Origin':base}).json()
    assert planned.get('code')!=0
    time.sleep(1.1)
    checkout=api.post(base+'/api/payment/checkout',data={'product_id':'starter_monthly','payment_provider':'stripe','price':1},headers={'Origin':base})
    assert checkout.status==400 and checkout.json().get('code')!=0
    after=api.get(base+'/api/credits').json()['data']['balance']
    after_history=api.get(base+'/api/images?limit=8').json()['data']['items']
    assert before==after and len(before_history)==len(after_history)==0
    report['local_signup_session_balance']='passed'
    report['unconfigured_model_preflight']={'blocked':True,'message':preflight.get('message'),'credits_unchanged':True,'no_tasks_created':True}
    report['checkout']={'preview_product_blocked':True,'unconfigured_stripe_blocked':True,'live_transaction_tested':False}
    page.reload(wait_until='networkidle')
    assert str(after) in page.locator('.sd-credits').inner_text()
    report['header_real_balance']='passed'
    history_link=page.locator('.seedream-generator__result-nav a[href="/settings/history"]')
    assert history_link.count()==1
    favorites_link=page.locator('.seedream-generator__result-nav a[href="/settings/assets#favorites"]')
    assert favorites_link.count()==1
    favorites_link.click()
    page.wait_for_url('**/settings/assets#favorites')
    page.locator('.banana-assets-nav button.active').filter(has_text='Favorites').wait_for()
    assert len(api.get(base+'/api/images?limit=8').json()['data']['items'])==0
    report['results_history_favorites_real_routes']='passed'
    page.goto(base,wait_until='networkidle')
    page.set_viewport_size({'width':390,'height':844})
    page.get_by_role('button',name='Open menu',exact=True).click()
    assert page.locator('#sd-mobile-nav').is_visible()
    page.get_by_role('button',name='Close menu',exact=True).click()
    theme=page.get_by_role('button',name='Switch theme',exact=True)
    assert theme.is_visible()
    theme.click()
    page.wait_for_function("document.documentElement.classList.contains('light')")
    assert page.locator('.banana-generator__recent h3').evaluate('(e)=>getComputedStyle(e).color')=='rgb(16, 43, 70)'
    page.screenshot(path=str(out/'theme-light-390.png'),full_page=True)
    theme.click()
    page.set_viewport_size({'width':320,'height':844})
    for control in page.locator('.sd-header__actions button:visible, .sd-menu-toggle').all():
        box=control.bounding_box()
        assert box and box['x']>=0 and box['x']+box['width']<=321,box
    page.set_viewport_size({'width':390,'height':844})
    page.locator('.sd-faq-item summary').first.click()
    assert page.locator('.sd-faq-item').first.get_attribute('open') is not None
    report['mobile_menu_theme_faq']='passed'
    assert not errors,errors
    report['browser_errors']=errors
    page.goto(base+'/zh',wait_until='networkidle')
    assert page.locator('html').get_attribute('lang')=='zh'
    assert '图像生成器' in page.locator('h1').inner_text()
    report['chinese_route']='passed'
    browser.close()
report['status']='passed'
(out/'functional-results.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
print(json.dumps(report,indent=2,ensure_ascii=False))
