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
  for w,h,mode in [(1440,900,'normal'),(1024,768,'normal'),(844,390,'normal'),(390,844,'normal'),(320,568,'normal'),(390,844,'reduce'),(390,844,'nojs')]:
   ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<600,is_mobile=w<600,reduced_motion='reduce' if mode=='reduce' else 'no-preference',java_script_enabled=mode!='nojs')
   page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base+filename,wait_until='networkidle')
   for chapter,height in [('about',1600),('last-word',1067)]:
    section=page.locator('#'+chapter)
    section.scroll_into_view_if_needed()
    img=section.locator('img')
    assert img.evaluate('i=>i.decode().then(()=>i.naturalWidth==='+str(900 if chapter=='about' else 1600)+' && i.naturalHeight==='+str(height)+')')
    assert img.evaluate('i=>getComputedStyle(i).transform==="none"')
    assert section.locator('h2').is_visible()
    assert section.locator('.text-link').is_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    if mode=='reduce':assert section.locator('.chapter-copy').evaluate('e=>getComputedStyle(e).transform==="none"')
    section.screenshot(path=str(out/f'n03-{lang}-{w}-{mode}-{chapter}.png'))
   assert not errors,errors
   ctx.close()
 browser.close()
server.shutdown()
print('N03: 14 chapter and fallback configurations passed.')
