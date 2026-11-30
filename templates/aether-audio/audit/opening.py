from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=root/'audit'/'captures';out.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch()
 for w,h in [(1440,900),(1920,1080),(1024,768),(844,390),(390,844),(320,568)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_port}/?particles=off',wait_until='networkidle')
  assert page.locator('#product').evaluate('i=>i.decode().then(()=>i.naturalWidth===941&&i.naturalHeight===673)')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert page.locator('h1').is_visible()
  page.screenshot(path=str(out/f'opening-{w}x{h}.png'))
  page.locator('.explore').click();assert page.locator('#form-title').is_visible()
  page.screenshot(path=str(out/f'platinum-{w}x{h}.png'))
  assert not errors,errors;page.close()
 browser.close()
server.shutdown()
print('A03 actual photo opening and native navigation checks passed.')
