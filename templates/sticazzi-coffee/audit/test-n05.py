from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'audit'/'captures';out.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch()
 for w,h in [(1920,1080),(1440,900),(1024,768),(844,390),(390,844),(320,568)]:
  for enabled in [True,False]:
   ctx=browser.new_context(viewport={'width':w,'height':h},locale='en-US',java_script_enabled=enabled,has_touch=w<600,is_mobile=w<600)
   page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base+'index.html?v=N07',wait_until='networkidle')
   for lang in ['it','en','it']:
    page.locator('.languages a[hreflang='+lang+']').click()
    page.wait_for_load_state('networkidle')
    assert page.locator('html').get_attribute('lang')==lang
    assert page.locator('html').get_attribute('translate')=='no'
    assert page.locator('.languages [aria-current=page]').get_attribute('hreflang')==lang
    assert ('it.html' if lang=='it' else 'index.html') in page.url
    assert 'v=N07' in page.url
    assert page.locator('#hero-title .accent').inner_text()==('Il caffè no.' if lang=='it' else 'Coffee isn’t.')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    if enabled:
     page.locator('.art img').evaluate_all('els=>Promise.all(els.map(i=>i.decode()))')
     if w>760:
      bag=page.locator('.art .pouch').bounding_box();cup=page.locator('.art .cup').bounding_box()
      overlap=min(bag['x']+bag['width'],cup['x']+cup['width'])-max(bag['x'],cup['x'])
      vertical=min(bag['y']+bag['height'],cup['y']+cup['height'])-max(bag['y'],cup['y'])
      assert overlap>0 and vertical>0,(w,h,bag,cup)
     page.screenshot(path=str(out/f'n05-{lang}-{w}-{h}-hero.png'))
   page.reload(wait_until='networkidle')
   assert page.locator('html').get_attribute('lang')=='it'
   page.locator('.hero .text-link').click()
   assert page.locator('html').get_attribute('lang')=='it'
   if enabled:
    page.locator('button[data-roast=filter]').click()
    page.wait_for_function("document.querySelector('.roasts').dataset.active==='filter' && document.querySelector('.roast-word').textContent==='FILTRO'")
    assert page.locator('.roast-word').inner_text()=='FILTRO'
    assert page.locator('[data-panel=filter]').is_visible()
   assert 'it.html' in page.url
   assert not errors,errors
   ctx.close()
 browser.close()
server.shutdown()
print('N05: desktop overlap and explicit bilingual navigation passed at six sizes, with and without JavaScript.')
