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
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'?particles=off',wait_until='networkidle')
  page.locator('#form-product').evaluate('e=>{e.loading="eager";return e.decode()}')
  page.locator('.journey-product').evaluate('e=>e.decode()')
  edge=page.locator('.hero').evaluate('e=>e.getBoundingClientRect().bottom+scrollY')
  for i,f in enumerate([1.05,.91,.87,.75,.5,.25,.05,.01,-.05,.05,.25,.5,.75,.87,.91,1.05]):
   page.evaluate('(y)=>scrollTo(0,y)',edge-h*f)
   page.wait_for_timeout(80)
   state=page.evaluate("""()=>{const nodes=[...document.querySelectorAll('#product,#form-product,.journey-product')];const visible=nodes.filter(e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility==='visible'});const t=document.querySelector('.journey-product');const r=t.getBoundingClientRect(),m=new DOMMatrixReadOnly(getComputedStyle(t).transform);return {p:+document.body.dataset.journeyProgress,owner:document.body.dataset.journeyOwner,count:visible.length,rigid:Math.abs(m.a*m.a+m.b*m.b-1)<.001&&Math.abs(m.c*m.c+m.d*m.d-1)<.001,onscreen:r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1}}""")
   assert state['count']==1,(w,h,f,state)
   assert not state['overflow'],(w,h,f,state)
   if .05<=f<=.87:
    assert state['owner']=='transit' and state['rigid'] and state['onscreen'],(w,h,f,state)
   if f>=.91:assert state['owner']=='hero',(w,h,f,state)
   if f<=.01:assert state['owner']=='form',(w,h,f,state)
   if i in [0,3,4,5,7]:page.screenshot(path=str(out/f'descent-{w}x{h}-{i}.png'))
  page.locator('.explore').click()
  page.wait_for_timeout(80)
  assert page.locator('body').get_attribute('data-journey-owner')=='form'
  assert not errors,errors
  page.close()
 for reduced,enabled in [('reduce',True),('no-preference',False)]:
  page=browser.new_page(viewport={'width':390,'height':844},reduced_motion=reduced,java_script_enabled=enabled)
  page.goto(base+'?particles=off',wait_until='networkidle');page.locator('.explore').click()
  page.locator('#form-product').wait_for(state='visible')
  assert page.locator('#form-title').is_visible()
  if enabled:assert not page.locator('.journey-product').is_visible()
  page.close()
 browser.close()
server.shutdown()
print('A04: exclusive shared element, rigid geometry, forward/reverse native scroll, static fallback across six viewports passed.')
