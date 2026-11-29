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
   assert page.locator('.art img').evaluate_all('els=>els.every(i=>i.complete&&i.naturalWidth>0)')
   assert page.locator('.art img').count()==2
   assert page.locator('canvas,input[type=range]').count()==0
   page.screenshot(path=str(out/f'{lang}-{w}-hero.png'))
   if w>=1000:
    loc=page.locator('.art');r=loc.bounding_box();pack=page.locator('.art .pouch')
    old=pack.evaluate('e=>getComputedStyle(e).transform')
    page.mouse.move(r['x']+r['width']*.85,r['y']+r['height']*.35)
    page.wait_for_timeout(400)
    assert old!=pack.evaluate('e=>getComputedStyle(e).transform')
    assert pack.evaluate('e=>{let m=new DOMMatrixReadOnly(getComputedStyle(e).transform);return Math.abs(m.a*m.a+m.b*m.b-1)<.001&&Math.abs(m.c*m.c+m.d*m.d-1)<.001}')
    page.screenshot(path=str(out/f'{lang}-{w}-hover.png'))
   page.locator('button[data-roast=filter]').click()
   page.wait_for_timeout(350)
   assert page.locator('[data-panel=filter]').is_visible()
   assert not errors,errors
   context.close()
 browser.close()
server.shutdown()
print('N02: 10 bilingual responsive configurations passed')
