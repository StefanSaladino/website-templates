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
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='networkidle')
  page.wait_for_function("document.body.dataset.particleRenderer==='webgl2'")
  assert int(page.locator('body').get_attribute('data-particle-count'))>1000
  top=page.locator('.form-track').evaluate('e=>e.getBoundingClientRect().top+scrollY')
  def scroll(f):page.evaluate('(y)=>scrollTo(0,y)',top+h*f)
  def wait_phase(phase):page.wait_for_function("(s)=>document.body.dataset.particlePhase===s",arg=phase)
  def progress():return float(page.locator('body').get_attribute('data-particle-progress'))
  def exclusive():
   return page.evaluate("""()=>{const b=document.body,r=b.dataset.particleRepresentation;const visible=[...document.querySelectorAll('#product,#form-product,.journey-product,.particle-field')].filter(e=>{const s=getComputedStyle(e);return s.visibility==='visible'&&s.display!=='none'});return visible.length===(r==='none'?0:1)}""")
  scroll(.17);wait_phase('dissolving');page.wait_for_function("Number(document.body.dataset.particleProgress)>.3")
  assert exclusive();y=page.evaluate('scrollY');p1=progress();page.wait_for_timeout(250);assert page.evaluate('scrollY')==y and progress()>p1
  page.screenshot(path=str(out/f'a05-{w}-dissolve.png'))
  wait_phase('absent');assert exclusive() and not page.locator('.particle-field').is_visible()
  scroll(.8);page.wait_for_timeout(200);assert progress()==1 and exclusive()
  scroll(0);wait_phase('reconstructing');page.wait_for_function("Number(document.body.dataset.particleProgress)<.7")
  assert exclusive();page.screenshot(path=str(out/f'a05-{w}-return.png'))
  scroll(.2);wait_phase('dissolving');wait_phase('absent')
  scroll(0);wait_phase('reconstructing');scroll(-1);wait_phase('assembled')
  assert progress()==0 and exclusive() and page.locator('#product').is_visible()
  assert not errors,errors
  page.close()
 for reduced,args in [('reduce',[]),('no-preference',['--disable-webgl'])]:
  fallback=browser if not args else p.chromium.launch(args=args)
  page=fallback.new_page(viewport={'width':390,'height':844},reduced_motion=reduced)
  page.goto(url,wait_until='networkidle');page.wait_for_function("document.body.dataset.particleRenderer==='static'")
  assert page.locator('#product').is_visible() and not page.locator('.particle-field').is_visible()
  page.locator('.explore').click();page.locator('#form-product').wait_for(state='visible')
  page.close()
  if args:fallback.close()
 browser.close()
server.shutdown()
print('A05: autonomous dissolve, absence persistence, reverse reconstruction, exclusive ownership and GPU/reduced-motion fallback passed.')
