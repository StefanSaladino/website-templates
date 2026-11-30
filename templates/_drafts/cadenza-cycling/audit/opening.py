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
 browser=p.chromium.launch()
 for w,h in [(1920,1080),(1440,900),(1024,768),(844,390),(390,844),(320,568)]:
  page=browser.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='networkidle');page.locator('#bike').evaluate('e=>e.decode()')
  page.wait_for_function("document.body.hasAttribute('data-portal-ready')")
  assert page.locator('#bike').evaluate('e=>e.naturalWidth===1600&&e.naturalHeight===1067')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert page.locator('#title').evaluate('e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight}')
  page.screenshot(path=str(out/f'c02-opening-{w}x{h}.png'))
  page.locator('.hero-foot a').click();page.wait_for_function("document.body.dataset.portalState==='road'");page.locator('.road-photo img').evaluate('e=>e.decode()')
  assert page.locator('.road-photo img').evaluate('e=>e.naturalWidth===1200')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  page.screenshot(path=str(out/f'c02-road-{w}x{h}.png'))
  page.locator('.road-copy a[href="#main"]').click();page.wait_for_function("document.body.dataset.portalState==='bicycle'");assert page.evaluate('scrollY<100')
  assert not errors,errors
  page.close()
 for enabled,reduced in [(False,'no-preference'),(True,'reduce')]:
  page=browser.new_page(viewport={'width':390,'height':844},java_script_enabled=enabled,reduced_motion=reduced)
  page.goto(url);page.locator('.hero-foot a').click();assert page.locator('#road-title').is_visible()
  assert page.locator('#bike').evaluate('e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).isIdentity')
  page.close()
 browser.close()
server.shutdown()
print('C02: original photographic plate, opening/road responsive composition, navigation and static fallback verified.')
