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
 for lang,filename in [('en','index.html'),('it','it.html')]:
  for w,h in [(1440,900),(1024,768),(844,390),(390,844),(320,568)]:
   context=browser.new_context(viewport={'width':w,'height':h},has_touch=w<600,is_mobile=w<600)
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base+filename,wait_until='networkidle')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert page.locator('img,canvas,input[type=range]').count()==0
   pack=page.locator('.product-stage .pack-espresso')
   measure='e=>{const m=new DOMMatrixReadOnly(getComputedStyle(e).transform);return [m.a,m.b,m.c,m.d,m.e,m.f,e.offsetWidth,e.offsetHeight]}'
   before=pack.evaluate(measure)
   if w>=1024:
    b=page.locator('.product-stage').bounding_box()
    page.mouse.move(b['x']+b['width']*.8,b['y']+b['height']*.3)
    page.wait_for_timeout(400);after=pack.evaluate(measure)
    assert abs(after[4]-before[4])>2,(before,after)
    assert abs(after[0]**2+after[1]**2-1)<.001
    assert abs(after[2]**2+after[3]**2-1)<.001
    assert after[6:]==before[6:]
    page.mouse.move(1,1);page.wait_for_timeout(550)
    assert abs(pack.evaluate(measure)[4]-before[4])<.15
   page.screenshot(path=str(out/f'{lang}-{w}-hero.png'))
   page.locator('button[data-roast=filter]').click()
   assert page.locator('[data-panel=filter]').is_visible()
   assert not page.locator('[data-panel=espresso]').is_visible()
   page.locator('button[data-roast=espresso]').click()
   assert page.locator('[data-panel=espresso]').is_visible()
   assert not errors,errors
   context.close()
  for opts in [{'reduced_motion':'reduce'},{'java_script_enabled':False}]:
   page=browser.new_page(viewport={'width':390,'height':844},**opts)
   page.goto(base+filename,wait_until='networkidle')
   assert page.locator('#last-word h2').is_visible()
   if not opts.get('java_script_enabled',True):assert page.locator('[data-panel=filter]').is_visible()
   page.close()
 browser.close()
server.shutdown()
print('N01: 14 bilingual responsive and fallback configurations passed')
