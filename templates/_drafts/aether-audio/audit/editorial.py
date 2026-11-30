from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=root/'audit'/'captures';out.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for w,h in [(1920,1080),(1440,900),(1024,768),(844,390),(390,844),(320,568)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'?particles=off',wait_until='networkidle')
  page.locator('.explore').click();page.locator('#form-product').wait_for(state='visible')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert page.locator('.form').evaluate('e=>Number(getComputedStyle(e).getPropertyValue("--entry-bridge"))<.02')
  page.screenshot(path=str(out/f'a06b-form-{w}x{h}.png'))
  page.locator('.silence').evaluate('e=>e.scrollIntoView({block:"start"})')
  page.locator('.listening-photo img').evaluate('e=>e.decode()')
  page.wait_for_timeout(100)
  assert page.locator('.listening-photo img').evaluate('e=>e.naturalWidth>900&&e.naturalHeight>=1400')
  assert page.locator('#silence-title').is_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert page.locator('#silence-title').evaluate("""e=>{const br=e.querySelectorAll('br')[1],em=e.querySelector('em');const range=document.createRange();range.selectNodeContents(e.childNodes[2]);const a=range.getBoundingClientRect();return getComputedStyle(br).display!=='none'&&em.getBoundingClientRect().top>=a.top+a.height*.65}""")
  assert page.locator('.return-form').evaluate('e=>{const r=e.getBoundingClientRect(),s=e.closest(".silence").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=s.bottom+1&&r.height>=44}')
  page.screenshot(path=str(out/f'a06b-closing-{w}x{h}.png'))
  page.locator('.return-form').click();page.locator('#product').wait_for(state='visible')
  assert not errors,errors
  page.close()
 browser.close()
server.shutdown()
print('A06 closing photograph, reflow, return navigation and desktop/mobile screenshots passed.')
