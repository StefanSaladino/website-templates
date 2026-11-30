from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1];out=root/'audit'/'captures';out.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='networkidle');page.wait_for_function("document.body.dataset.speedRenderer==='webgl2'")
  allocations=page.locator('body').get_attribute('data-speed-allocations')
  assert page.locator('body').get_attribute('data-speed-warm') is not None
  top=page.locator('.ride-track').evaluate('e=>e.getBoundingClientRect().top+scrollY');sh=page.locator('.ride-stage').evaluate('e=>e.clientHeight')
  def scroll(f):return page.evaluate('y=>{scrollTo(0,y);return scrollY}',top+sh*f)
  def phase(s):page.wait_for_function('s=>document.body.dataset.speedPhase===s',arg=s,timeout=20000)
  def trace():
   return page.evaluate("""()=>{window.__trace=[];const b=document.body;let last='';new MutationObserver(()=>{const p=+b.dataset.speedProgress,s=b.dataset.speedPhase,k=p+':'+s;if(k===last)return;last=k;window.__trace.push({p,s,y:scrollY,t:performance.now()})}).observe(b,{attributes:true,attributeFilter:['data-speed-progress','data-speed-phase']})}""")
  trace();scroll(1.10);phase('settled')
  assert abs(page.locator('.ride-stage').bounding_box()['y'])<=1
  forward=page.evaluate('window.__trace');r=[x for x in forward if x['s']=='accelerating' and 0<x['p']<1]
  assert len(r)>=2 and r[-1]['p']>r[0]['p'],forward
  assert max(x['y'] for x in r)-min(x['y'] for x in r)<=1
  assert not page.locator('.speed-field').evaluate("e=>e.hasAttribute('data-active')")
  assert page.locator('.road-photo img').evaluate('e=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(e).transform).a-1.32)<.001')
  page.evaluate('window.__trace=[]');scroll(1.01);phase('ready')
  assert page.locator('.road-photo img').evaluate('e=>Math.abs(new DOMMatrixReadOnly(getComputedStyle(e).transform).a-1)<.001')
  reverse=page.evaluate('window.__trace');r=[x for x in reverse if x['s']=='returning' and 0<x['p']<1]
  assert len(r)>=2 and r[-1]['p']<r[0]['p'],reverse
  assert max(x['y'] for x in r)-min(x['y'] for x in r)<=1
  assert page.locator('body').get_attribute('data-speed-allocations')==allocations
  scroll(1.10)
  page.evaluate("""y=>new Promise(resolve=>{function watch(){if(+document.body.dataset.speedProgress>.25){scrollTo(0,y);resolve()}else requestAnimationFrame(watch)}watch()})""",top+sh*1.01)
  phase('ready')
  # A continuous native scroll through the new runway must not pull the road offscreen.
  scroll(1.10);phase('accelerating')
  for f in [1.4,1.9,2.4,2.85]:
   scroll(f)
   page.wait_for_timeout(100)
   bounds=page.locator('.ride-stage').bounding_box()
   assert abs(bounds['y'])<=1 and bounds['height']>=sh-1,(w,h,f,bounds)
   assert page.locator('body').get_attribute('data-portal-state')=='road'
  phase('settled')
  scroll(3.35);page.wait_for_timeout(100)
  bounds=page.locator('.ride-stage').bounding_box()
  assert bounds['y']<-sh*.25,(w,h,bounds)
  assert page.locator('.cadence').bounding_box()['y']<sh
  assert page.locator('body').get_attribute('data-speed-allocations')==allocations
  assert not errors,errors
  gaps=[round(b['t']-a['t'],2) for a,b in zip(forward,forward[1:])]
  (out/f'c06c-{w}x{h}-trace.json').write_text(json.dumps({'forward':forward,'reverse':reverse,'frameGapsMs':gaps,'allocations':allocations},indent=2))
  page.close()
  # Exact shader still frames, not a claim about live FPS.
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  page.goto(url+'?speed=off',wait_until='networkidle');page.wait_for_function("document.body.hasAttribute('data-portal-ready')")
  page.locator('.hero-foot a').click();page.wait_for_function("document.body.dataset.portalState==='road'")
  page.evaluate("""async()=>{const {createSpeedRenderer}=await import('/src/speed-renderer.mjs?v=C06b');const c=document.querySelector('.speed-field'),i=document.querySelector('.road-photo img');await i.decode();const r=createSpeedRenderer(c,i,document.querySelector('.ride-stage'));r.prepare();c.dataset.active='';window.__render=p=>r.draw(p)}""")
  for f in [0,.25,.5,.75,1]:
   assert page.evaluate('p=>window.__render(p)',f)
   page.screenshot(path=str(out/f'c06c-{w}x{h}-{f:.2f}.png'))
  page.close()
 for mode,args in [('reduce',[]),('no-preference',['--disable-webgl'])]:
  b=browser if not args else p.chromium.launch(args=args)
  page=b.new_page(viewport={'width':390,'height':844},reduced_motion=mode)
  page.goto(url,wait_until='networkidle')
  if args:page.wait_for_function("document.body.dataset.speedRenderer==='static'")
  assert not page.locator('body').evaluate("e=>e.hasAttribute('data-speed-ready')")
  page.locator('.hero-foot a').click();assert page.locator('#road-title').is_visible()
  page.close()
  if args:b.close()
 browser.close()
server.shutdown()
print('C05: autonomous forward/reverse speed, warmed allocation, static fallback and exact shader evidence.')
