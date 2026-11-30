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
 for lang,name in [('en','index.html'),('it','it.html')]:
  for w,h in [(1440,900),(1024,768),(390,844),(320,568)]:
   ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=w<600,is_mobile=w<600)
   page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(base+name,wait_until='networkidle')
   assert page.locator('.eyebrow,.chapter-index,.hero-meta > span').count()==0
   assert page.locator('.roast-options button').all_inner_texts()==(['Espresso','Filter'] if lang=='en' else ['Espresso','Filtro'])
   assert page.locator('.hero-meta a').count()==1
   page.locator('.roast-art img').evaluate_all('els=>Promise.all(els.map(i=>{i.loading="eager";return i.decode()}))')
   edge=page.locator('.hero').evaluate('e=>e.getBoundingClientRect().bottom+scrollY')
   # Cover the shoulders of the handoff as well as the original midpoint.
   for i,f in enumerate([1.15,1.0,.95,.9,.87,.86,.85,.75,.5,.25,.15,.14,.13,.1,0,-.15,.1,.5,.9,1.05]):
    page.evaluate('(y)=>scrollTo(0,y)',edge-h*f)
    page.wait_for_timeout(90)
    transit=page.locator('.travel-pouch')
    count=page.evaluate("""()=>[...document.querySelectorAll('.art .pouch,.roast-art img,.travel-pouch')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility==='visible'&&+s.opacity>.01&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth}).length""")
    assert count<=1,(w,h,f,count)
    if .15<=f<=.85:
     assert transit.is_visible(),(w,f)
     assert page.locator('.art .pouch').evaluate('e=>getComputedStyle(e).visibility==="hidden"')
     assert transit.evaluate('e=>{const m=new DOMMatrixReadOnly(getComputedStyle(e).transform);return Math.abs(m.a*m.a+m.b*m.b-1)<.001&&Math.abs(m.c*m.c+m.d*m.d-1)<.001}')
     if f==.15:assert transit.evaluate('e=>getComputedStyle(e).filter==="none"')
     assert page.locator('.roast-art').evaluate("e=>getComputedStyle(e,'::before').opacity==='0'")
     if f in [.85,.5,.15]:page.screenshot(path=str(out/f'n04b-{lang}-{w}-{i}.png'))
    elif f<.13 or f>.87:assert not transit.is_visible()
   page.locator('button[data-roast=filter]').click()
   page.wait_for_timeout(400)
   assert page.locator('.roasts').get_attribute('data-active')=='filter'
   assert page.locator('.art .pouch').get_attribute('src').endswith('pouch-filter.webp?v=N04d')
   assert page.locator('.roast-word').inner_text()==('FILTRO' if lang=='it' else 'FILTER')
   page.locator('#espresso').scroll_into_view_if_needed()
   page.wait_for_timeout(700)
   assert page.locator('.roast-art img[data-photo=filter]').evaluate('e=>getComputedStyle(e).filter==="none"')
   assert page.locator('.roast-art').evaluate("""e=>{const s=getComputedStyle(e,'::before');return s.backgroundImage.startsWith('radial-gradient')&&s.filter==='none'}""")
   page.locator('#espresso').screenshot(path=str(out/f'n04c-{lang}-{w}-filter.png'))
   page.locator('button[data-roast=espresso]').click()
   page.wait_for_timeout(700)
   assert page.locator('.roast-art img[data-photo=espresso]').evaluate('e=>getComputedStyle(e).filter==="none"')
   assert page.locator('.roast-art').evaluate("""e=>{const s=getComputedStyle(e,'::before');return s.backgroundImage.startsWith('radial-gradient')&&s.filter==='none'}""")
   page.locator('#espresso').screenshot(path=str(out/f'n04c-{lang}-{w}-espresso.png'))
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   page.locator('#about').scroll_into_view_if_needed()
   assert page.locator('#about img').evaluate('i=>i.decode().then(()=>i.naturalWidth===900&&i.naturalHeight===1600)')
   assert not errors,errors
   ctx.close()
  page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
  page.goto(base+name,wait_until='networkidle')
  page.evaluate('scrollTo(0,document.querySelector(".hero").offsetHeight-innerHeight*.5)')
  page.wait_for_timeout(80)
  assert not page.locator('.travel-pouch').is_visible()
  assert page.evaluate("document.body.dataset.pouchOwner==='hero'||document.body.dataset.pouchOwner==='roast'")
  page.close()
 browser.close()
server.shutdown()
print('N04: bilingual handoff, reverse scroll, roast selection and reduced-motion checks passed.')
