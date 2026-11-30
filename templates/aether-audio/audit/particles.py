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
TRACE="""()=>{const b=document.body;window.__aetherTrace=[];let last='';new MutationObserver(()=>{const r=b.dataset.particleRepresentation,p=Number(b.dataset.particleProgress),phase=b.dataset.particlePhase;const k=[p,phase,r].join(':');if(k===last)return;last=k;const visible=[...document.querySelectorAll('#product,#form-product,.journey-product')].filter(e=>{const s=getComputedStyle(e);return s.visibility==='visible'&&s.display!=='none'}).length+(r==='particles'?1:0);window.__aetherTrace.push({p,phase,r,y:scrollY,t:performance.now(),visible})}).observe(b,{attributes:true,attributeFilter:['data-particle-progress','data-particle-phase','data-particle-representation']})}"""
def segment(page,phase,start,end):
 trace=page.evaluate('window.__aetherTrace');records=[x for x in trace if x['phase']==phase and 0<x['p']<1]
 assert len(records)>=2,(phase,trace)
 assert all(x['visible']==(0 if x['r']=='none' else 1) for x in records),(phase,records)
 assert all(abs(x['y']-start)<=1 for x in records),(phase,start,records)
 assert (records[-1]['p']>records[0]['p'] if end==1 else records[-1]['p']<records[0]['p']),(phase,records)
 return trace
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='networkidle');page.wait_for_function("document.body.dataset.particleRenderer==='webgl2'")
  assert int(page.locator('body').get_attribute('data-particle-count'))>1000
  assert page.locator('body').get_attribute('data-particle-warm') is not None
  allocations=page.locator('body').get_attribute('data-particle-allocations')
  assert page.locator('.particle-field').is_visible()
  top=page.locator('.form-track').evaluate('e=>e.getBoundingClientRect().top+scrollY')
  def scroll(f):return page.evaluate('(y)=>{scrollTo(0,y);return scrollY}',top+h*f)
  def phase(s):page.wait_for_function("(s)=>document.body.dataset.particlePhase===s",arg=s,timeout=20000)
  page.evaluate(TRACE)
  # Collect requestAnimationFrame gaps near trigger independently of the particle trace.
  page.evaluate("""()=>{window.__frameTimes=[];window.__sampleFrames=true;function frame(t){window.__frameTimes.push(t);if(window.__sampleFrames)requestAnimationFrame(frame)}requestAnimationFrame(frame)}""")
  y=scroll(.17);phase('absent')
  page.evaluate('window.__sampleFrames=false')
  times=page.evaluate('window.__frameTimes')
  assert len(times)>=3,times
  gaps=[round(b-a,2) for a,b in zip(times,times[1:])]
  metrics={'viewport':[w,h],'fragmentCount':int(page.locator('body').get_attribute('data-particle-count')),'warmMs':int(page.locator('body').get_attribute('data-particle-warm')),'frameGapsMs':gaps,'maxGapMs':max(gaps),'allocations':allocations}
  print('A06d software GPU cadence:',json.dumps(metrics))
  (out/f'a06d-{w}x{h}-performance.json').write_text(json.dumps(metrics,indent=2))
  forward=segment(page,'dissolving',y,1)
  assert page.locator('.particle-field').is_visible() and page.locator('body').get_attribute('data-particle-representation')=='none'
  assert page.locator('body').get_attribute('data-particle-allocations')==allocations
  scroll(.8);page.wait_for_timeout(150);assert page.locator('body').get_attribute('data-particle-phase')=='absent'
  page.evaluate('window.__aetherTrace=[]');y=scroll(0);phase('assembled')
  reverse=segment(page,'reconstructing',y,0)
  assert page.locator('#form-product').is_visible()
  assert page.locator('body').get_attribute('data-particle-allocations')==allocations
  # Reversal using a page-side condition avoids roundtrip latency during a live run.
  page.evaluate('window.__aetherTrace=[]');scroll(.2)
  page.evaluate("""top=>new Promise(resolve=>{const watch=()=>{const b=document.body;if(b.dataset.particlePhase==='absent'||+b.dataset.particleProgress>.2){scrollTo(0,top);resolve()}else requestAnimationFrame(watch)};watch()})""",top)
  phase('assembled');scroll(-1);page.locator('#product').wait_for(state='visible')
  (out/f'a05b-{w}x{h}-trace.json').write_text(json.dumps({'forward':forward,'reverse':reverse,'reversal':page.evaluate('window.__aetherTrace')},indent=2))
  assert not errors,errors
  page.close()
  # Deterministic still-frame evidence from the exact shader and photograph.
  # This is a render-only harness, not a claim about live cadence.
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  page.goto(url+'?particles=off',wait_until='networkidle')
  page.locator('.explore').click();page.locator('#form-product').wait_for(state='visible')
  page.evaluate("""async()=>{const img=document.querySelector('#form-product');await img.decode();const {createRenderer}=await import('/src/photo-fragments.mjs?v=A06d');const canvas=document.createElement('canvas');canvas.className='particle-field';document.body.append(canvas);const renderer=createRenderer(canvas,img);const r=img.getBoundingClientRect(),s=getComputedStyle(img),m=new DOMMatrixReadOnly(s.transform);const pose={x:r.left+r.width/2,y:r.top+r.height/2,w:parseFloat(s.width),angle:Math.atan2(m.b,m.a)*180/Math.PI};document.body.dataset.particleRepresentation='particles';window.__renderFrame=p=>renderer.draw(pose,p)}""")
  for f in [0,.25,.48,.60,.68,.80,.95,1]:
   assert page.evaluate('p=>window.__renderFrame(p)',f)
   page.screenshot(path=str(out/f'a05b-{w}x{h}-frame-{f:.2f}.png'))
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
print('A05b: live autonomous progress traces and exact shader still-frame captures; reverse, repeated crossing, fallback and exclusive ownership.')
