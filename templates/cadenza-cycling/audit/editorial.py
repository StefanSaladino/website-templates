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
  page.goto(url+'?speed=off',wait_until='networkidle')
  page.wait_for_function("document.body.hasAttribute('data-portal-ready')")
  for selector in ['.cadence','.craft','.finish']:
   page.locator(selector).evaluate('e=>e.scrollIntoView({block:"start"})')
   page.locator(selector).locator('img').evaluate_all('els=>Promise.all(els.map(e=>e.decode()))')
   if selector!='.craft':page.wait_for_function('s=>document.querySelector(s).hasAttribute("data-entered")',arg=selector)
   else:
    for item in page.locator('.craft-figure').all():
     item.scroll_into_view_if_needed();item.wait_for(state='visible')
    page.locator(selector).evaluate('e=>e.scrollIntoView({block:"start"})')
   page.wait_for_timeout(1350)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert page.locator(selector+' h2').is_visible()
   page.screenshot(path=str(out/f'c06-{selector[1:]}-{w}x{h}.png'))
  assert page.locator('.craft-window img').evaluate_all('els=>els.every(e=>e.naturalWidth===1600&&e.naturalHeight===1067)')
  assert page.locator('.finish h2 span').evaluate('e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width<=e.parentElement.clientWidth+1}')
  page.locator('.ride-again').click();page.wait_for_function("document.body.dataset.portalState==='bicycle'")
  assert page.evaluate('scrollY<100') and not errors,errors
  page.close()
 for enabled,mode in [(False,'no-preference'),(True,'reduce')]:
  page=browser.new_page(viewport={'width':390,'height':844},java_script_enabled=enabled,reduced_motion=mode)
  page.goto(url,wait_until='networkidle')
  page.locator('.craft').scroll_into_view_if_needed()
  assert page.locator('#craft-title').is_visible()
  page.locator('.finish').scroll_into_view_if_needed()
  assert page.locator('#finish-title').is_visible()
  assert page.locator('.finish h2 span').evaluate('e=>getComputedStyle(e).animationName==="none"')
  page.locator('.ride-again').click();assert page.evaluate('scrollY<100')
  page.close()
 browser.close()
server.shutdown()
print('C06: editorial chapters, original photo crops, responsive typography, return links, static and reduced motion.')
