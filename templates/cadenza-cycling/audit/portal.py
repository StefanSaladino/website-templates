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
  page.goto(url,wait_until='networkidle');page.wait_for_function("document.body.hasAttribute('data-portal-ready')")
  top=page.locator('.ride-track').evaluate('e=>e.getBoundingClientRect().top+scrollY');stage_h=page.locator('.ride-stage').evaluate('e=>e.clientHeight')
  samples={}
  for f in [0,.13,.25,.5,.75,1.01,.75,.5,.25,.13,0]:
   page.evaluate('y=>scrollTo(0,y)',top+stage_h*f)
   page.wait_for_timeout(100)
   data=page.evaluate("""()=>{const s=document.querySelector('.ride-stage'),b=document.querySelector('#bike'),r=document.querySelector('.road'),c=getComputedStyle(r);return {p:+document.body.dataset.portalProgress,state:document.body.dataset.portalState,x:parseFloat(r.style.getPropertyValue('--iris-x')),y:parseFloat(r.style.getPropertyValue('--iris-y')),radius:parseFloat(r.style.getPropertyValue('--iris-r')),opacity:+c.opacity,clip:c.clipPath,roadInert:r.inert,heroInert:document.querySelector('.hero').inert,width:s.clientWidth,height:s.clientHeight,overflow:document.documentElement.scrollWidth>innerWidth+1,transform:+document.body.dataset.cameraScale,camera:document.body.hasAttribute('data-wheel-camera')}}""")
   assert not data['overflow'] and data['radius']>0,(w,h,f,data)
   assert data['roadInert']!=(data['state']=='road') and data['heroInert']==(data['state']=='road')
   if f==0:assert data['state']=='bicycle' and data['opacity']==0 and not data['camera']
   if f==1.01:assert data['state']=='road' and data['clip']=='none' and data['opacity']==1 and not data['camera']
   if 0<f<1:
    assert data['state']=='iris' and data['camera']
    error=page.evaluate("""()=>{const p=document.querySelector('.wheel-camera img').getBoundingClientRect(),s=document.querySelector('.ride-stage').getBoundingClientRect(),r=document.querySelector('.road');return Math.max(Math.abs(p.left-s.left+p.width*1260/1600-parseFloat(r.style.getPropertyValue('--iris-x'))),Math.abs(p.top-s.top+p.height*738/1067-parseFloat(r.style.getPropertyValue('--iris-y'))),Math.abs(p.width*268/1600-parseFloat(r.style.getPropertyValue('--iris-r'))))}""")
    assert error<1.2,(w,h,f,error)
   if f in samples:
    for k in ['p','x','y','radius','transform']:assert abs(samples[f][k]-data[k])<1.1,(w,h,f,k,samples[f],data)
   else:
    samples[f]=data
    page.screenshot(path=str(out/f'c06a-{w}x{h}-{f:.2f}.png'))
  assert not errors,errors
  page.close()
 browser.close()
server.shutdown()
print('C04: measured wheel iris, exact end cover, forward/reverse geometry, six viewports and native scroll.')
