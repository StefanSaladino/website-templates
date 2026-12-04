import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const out='boomer-editorial-evidence';mkdirSync(out,{recursive:true});
const url='http://127.0.0.1:8080/templates/_drafts/boomer-automation/editorial.html';
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function geometry(page,i){return page.locator('[data-art="'+i+'"]').evaluate(a=>{const im=a.querySelector('img').getBoundingClientRect(),cap=a.querySelector('.art-caption').getBoundingClientRect();return{gap:cap.top-im.bottom,left:im.left,right:im.right,width:im.width,height:im.height,captionBottom:cap.bottom,captionTop:cap.top,imageTop:im.top,visible:getComputedStyle(a.querySelector('.art-caption')).visibility}})}
async function verify(page,label,mobile){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.locator('#opening').waitFor({state:'visible'});
  if(mobile&&label.startsWith('webkit'))await page.locator('#opening').waitFor({state:'hidden',timeout:8000});else{await page.locator('#skip-opening').click();await page.locator('#opening').waitFor({state:'hidden'})}
  await settle(page);
  assert(await page.evaluate(()=>document.activeElement===document.body||document.activeElement===document.documentElement));
  assert(await page.evaluate(()=>!document.querySelector('main').inert&&!document.querySelector('#main').hasAttribute('tabindex')&&!document.documentElement.classList.contains('opening-active')));
  assert.equal(await page.locator('.brand').evaluate(e=>getComputedStyle(e).webkitTapHighlightColor),'rgba(0, 0, 0, 0)');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.screenshot({path:out+'/'+label+'-hero.png'});
  const seam=await page.evaluate(()=>({hero:document.querySelector('.hero').offsetHeight,work:document.querySelector('.work').offsetTop,height:innerHeight}));assert(Math.abs(seam.work-seam.hero)<=2,'hero/work seam must be adjacent');
  for(const fraction of [.25,.5,.75,1]){await page.evaluate(({seam,fraction})=>scrollTo({top:Math.max(0,seam.work-seam.height*(1-fraction)),behavior:'instant'}),{seam,fraction});await settle(page);assert(await page.locator('.hero-copy').evaluate(e=>getComputedStyle(e).opacity==='1'));assert(await page.locator('.stage').evaluate(e=>getComputedStyle(e).opacity==='1'));await page.screenshot({path:out+'/'+label+'-handoff-'+fraction+'.png'})}
  if(mobile){
    assert.equal(await page.locator('html.motion').count(),0);
    const states=await page.locator('.artwork').evaluateAll(a=>a.map(e=>({top:e.offsetTop,inert:e.inert})));assert(states.every((s,i)=>!s.inert&&(!i||s.top>states[i-1].top)));
    for(const i of [0,1,2,3,4,2,0]){const art=page.locator('[data-art="'+i+'"]');await art.locator('img').evaluate(e=>{e.loading='eager';return e.decode()});await art.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await settle(page);const g=await geometry(page,i);assert(g.gap>=10&&g.left>=-1&&g.right<=(await page.evaluate(()=>innerWidth))+1&&Math.abs(g.width/g.height-1.6)<.025,'mobile image/caption geometry');assert(g.captionBottom<=(await page.evaluate(()=>innerHeight))+1&&g.imageTop>=-1,'mobile complete artwork and caption');await page.screenshot({path:out+'/'+label+'-work-'+i+'.png'})}
    for(const height of [620,740,844]){await page.setViewportSize({width:page.viewportSize().width,height});await page.locator('[data-art="2"]').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await settle(page);assert((await geometry(page,2)).gap>=10);assert.equal(await page.locator('html.motion').count(),0)}
  }else{
    assert.equal(await page.locator('html.motion').count(),1);
    for(const t of [0,.7,.83,.95,1,1.8,2,3,4,2,0]){await page.locator('.work').evaluate((w,t)=>scrollTo({top:scrollY+w.getBoundingClientRect().top+(w.offsetHeight-w.querySelector('.stage').offsetHeight)*t/4,behavior:'instant'}),t);await settle(page);const i=Number(await page.locator('.artwork[data-active=true]').getAttribute('data-art'));await page.locator('[data-art="'+i+'"] img').evaluate(e=>e.decode());const g=await geometry(page,i);assert(g.gap>=10&&g.captionBottom<=await page.evaluate(()=>innerHeight)+1,'desktop caption geometry');assert.equal(await page.locator('.artwork .art-caption').evaluateAll(es=>es.filter(e=>getComputedStyle(e).visibility==='visible').length),1);assert(await page.locator('.stage').evaluate(s=>Math.abs(s.getBoundingClientRect().top)<3));await page.screenshot({path:out+'/'+label+'-work-'+t+'.png'})}
  }
  await page.locator('[data-service="3"]').click();assert(await page.locator('[data-panel="3"]').isVisible());assert.deepEqual(errors,[]);console.log('PASS '+label);
}
const chromiumBrowser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{for(const [w,h] of [[1440,900],[390,844],[320,568]]){const page=await chromiumBrowser.newPage({viewport:{width:w,height:h}});await verify(page,'chromium-'+w,w<=700);await page.close()}const page=await chromiumBrowser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await page.goto(url);assert(!await page.locator('#opening').isVisible());assert.equal(await page.locator('.artwork[aria-hidden=true]').count(),0);await page.close();const fallback=await chromiumBrowser.newPage({viewport:{width:1440,height:900},javaScriptEnabled:false});await fallback.goto(url);assert(await fallback.locator('.fallback').isVisible());assert.equal(await fallback.locator('.artwork').count(),5);await fallback.close();console.log('PASS reduced motion and no JS')}finally{await chromiumBrowser.close()}
const safari=await webkit.launch();try{const page=await safari.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});await verify(page,'webkit-mobile',true);await page.locator('#replay-opening').click();await page.locator('#opening').waitFor({state:'visible'});await page.locator('#skip-opening').tap();await page.locator('#opening').waitFor({state:'hidden'});assert(await page.evaluate(()=>document.activeElement===document.body||document.activeElement===document.documentElement));await page.screenshot({path:out+'/webkit-replay-handoff.png'});await page.close();console.log('PASS WebKit replay')}finally{await safari.close()}
