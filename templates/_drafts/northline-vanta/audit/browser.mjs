import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('/tmp/vanta-review',{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/templates/_drafts/northline-vanta/',{waitUntil:'networkidle'});
  await page.waitForSelector('#ride-track.is-motion');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.iceTexture==='ready');
  const scroll=async p=>{await page.evaluate(p=>{const t=document.querySelector('#ride-track'),hero=t.firstElementChild;window.scrollTo({top:Math.round((t.offsetHeight-hero.offsetHeight)*p),behavior:'instant'})},p);await page.waitForTimeout(150)};
  const transforms=()=>page.locator('.rigid-pad').evaluateAll(es=>es.map(e=>e.style.transform));
  await scroll(0);const still=await transforms();const lens=Number(await page.locator('#ride-track').getAttribute('data-pad-length'));await scroll(.12);assert.deepEqual(await transforms(),still);assert.equal(await page.locator('#ice-spray').isVisible(),false);
  const push=async(p,phase,side,target,minPixels)=>{
    await scroll(p);
    if(phase.startsWith('slide-')){await page.waitForFunction(phase=>{const t=document.querySelector('#ride-track');return t.dataset.movement===phase&&Number(t.dataset.pushLoad)>.999&&Number(t.dataset.phaseProgress)>=.22&&Number(t.dataset.phaseProgress)<.32&&t.dataset.action==='load'},phase,{timeout:4000});const loading=await page.locator('.rigid-pad').evaluateAll(es=>es.map(e=>Math.abs(Math.atan2(new DOMMatrix(getComputedStyle(e).transform).b,new DOMMatrix(getComputedStyle(e).transform).a)*180/Math.PI)));const i=side==='left'?0:1;assert.ok(loading[i]>=44&&loading[i]<=49&&Math.abs(loading[1-i]-90)<.01,JSON.stringify(loading));assert.equal(await page.locator('#ice-spray').isVisible(),false);
      const lead=await page.locator(i===0?'#pad-right':'#pad-left').evaluate(e=>e.style.transform);
      await page.waitForTimeout(100);
      const hold=await page.evaluate(()=>{const t=document.querySelector('#ride-track');return {load:Number(t.dataset.pushLoad),action:t.dataset.action}});
      assert.equal(hold.action,'load');assert.ok(hold.load>.99);assert.equal(await page.locator(i===0?'#pad-right':'#pad-left').evaluate(e=>e.style.transform),lead);
      await page.screenshot({path:'/tmp/vanta-review/'+viewport.width+'-'+phase+'-load.png'});
    }
    await page.waitForFunction(({phase,side})=>{const t=document.querySelector('#ride-track');return t.dataset.movement===phase&&t.dataset.pushSide===side&&Number(t.dataset.sprayStrength)>.45&&!document.querySelector('#ice-spray').hidden},{phase,side},{timeout:7000});
    const stats=await page.locator('#ice-spray').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let visible=0,max=0,minY=c.height,maxY=0;for(let i=3;i<d.length;i+=4){const a=d[i];if(a>30){visible++;const y=Math.floor((i/4)/c.width);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}max=Math.max(max,a)}return {visible,max,minY,maxY,height:c.height}});
    console.log('actual push',viewport,phase,side,stats);assert.ok(stats.visible>=minPixels&&stats.max>=100,JSON.stringify(stats));assert.ok(stats.maxY-stats.minY<=stats.height*.31,JSON.stringify(stats));assert.ok(Math.abs(Number(await page.locator('#ride-track').getAttribute('data-pad-length'))-lens)<.1,'camera scale changed during push');
    await page.waitForFunction(target=>Math.abs(Number(document.querySelector('#ride-track').dataset.glideProgress)-target)<1e-6,target,{timeout:7000});assert.equal(await page.locator('#ice-spray').isVisible(),false);
  };
  await push(.22,'shuffle-1','right',.28,20);await push(.32,'shuffle-2','left',.38,20);await push(.42,'shuffle-3','right',.48,20);
  await scroll(.52);await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='drop');assert.equal(await page.locator('#ice-spray').isVisible(),false);
  await page.waitForFunction(()=>Number(document.querySelector('#ride-track').dataset.glideProgress)>=.58);
  const seal=async()=>{const z=await page.evaluate(()=>{const t=document.querySelector('#ride-track'),s=document.querySelector('#hero-stage').getBoundingClientRect(),copy=document.querySelector('#hero-text').getBoundingClientRect();return {gap:Number(t.dataset.sealGap),ground:Number(t.dataset.ground),contact:t.dataset.contactY.split(',').map(Number),angles:[...document.querySelectorAll('.rigid-pad')].map(e=>Math.atan2(new DOMMatrix(getComputedStyle(e).transform).b,new DOMMatrix(getComputedStyle(e).transform).a)*180/Math.PI),pads:[...document.querySelectorAll('.rigid-pad')].map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,l:r.left,r:r.right,t:r.top,b:r.bottom}}),stage:{l:s.left,r:s.right,t:s.top,b:s.bottom},copy:{r:copy.right,b:copy.bottom}}});assert.ok(z.gap<=.1&&z.gap>=-10,JSON.stringify(z));assert.ok(z.contact.every(y=>Math.abs(y-z.ground)<1),JSON.stringify(z));assert.ok(Math.abs(z.angles[0]-90)<.01&&Math.abs(z.angles[1]+90)<.01);for(const p of z.pads)assert.ok(p.l>=z.stage.l-2&&p.r<=z.stage.r+2&&p.t>=z.stage.t-2&&p.b<=z.stage.b+2);assert.ok(z.stage.l>=z.copy.r-2||z.stage.t>=z.copy.b-2);return z.pads[0].x;};
  const dropped=await seal();assert.ok(Math.abs(Number(await page.locator('#ride-track').getAttribute('data-pad-length'))-lens)<.1,'camera scale changed during drop');await push(.65,'slide-left','right',.74,80);const left=await seal();assert.ok(left<dropped);await push(.81,'slide-right','left',.90,80);const right=await seal();assert.ok(right>left);assert.ok(Math.abs(Number(await page.locator('#ride-track').getAttribute('data-pad-length'))-lens)<.1,'camera scale changed during slides');assert.equal(await page.locator('#ice-contact').isVisible(),true);
  await scroll(.10);assert.equal(await page.locator('#ice-spray').isVisible(),false);assert.deepEqual(await transforms(),still);
  const construction=page.locator('#construction');
  assert.equal(await construction.evaluate(e=>e.tagName),'SECTION');
  assert.ok(await construction.evaluate(e=>!!(e.compareDocumentPosition(document.querySelector('#customize'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  const views=construction.locator('article figure img');
  assert.equal(await views.count(),5);
  for(let i=0;i<5;i++){const img=views.nth(i);await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());assert.equal(await img.isVisible(),true);assert.ok(await img.evaluate(e=>e.naturalWidth>0));if(viewport.width===390||viewport.width===1440)await page.screenshot({path:'/tmp/vanta-review/'+viewport.width+'-photo-'+i+'.png'});}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.locator('#custom-photo').evaluate(c=>{window.__vantaFaceBefore=c.getContext('2d').getImageData(0,0,c.width,c.height).data});
  await page.locator('#zone').selectOption('main-face');await page.locator('#hex').fill('#174ba5');await page.locator('#apply').click();assert.match(await page.locator('#photo-status').innerText(),/1 coloured areas/);
  const baseStats=await page.locator('#custom-photo').evaluate(c=>{const old=window.__vantaFaceBefore,data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let opaque=0,changed=0,alphaChanged=0,darkChanged=0,interior=0,pinholes=0;
    const blue=i=>data[i+3]>200&&data[i+2]-data[i]>55&&data[i]<100;
    const brightNeutral=i=>data[i+3]>200&&Math.min(data[i],data[i+1],data[i+2])>145&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])<45;
    for(let i=0;i<data.length;i+=4){if(data[i+3]!==old[i+3])alphaChanged++;if(old[i+3]>200){opaque++;if(Math.max(Math.abs(data[i]-old[i]),Math.abs(data[i+1]-old[i+1]),Math.abs(data[i+2]-old[i+2]))>15){changed++;if(Math.max(old[i],old[i+1],old[i+2])<75)darkChanged++;}}}
    for(let y=2;y<c.height-2;y++)for(let x=2;x<c.width-2;x++){const i=(y*c.width+x)*4;if(!blue(i-4)||!blue(i+4)||!blue(i-c.width*4)||!blue(i+c.width*4))continue;interior++;if(brightNeutral(i))pinholes++;}
    delete window.__vantaFaceBefore;return {opaque,changed,alphaChanged,darkChanged,interior,pinholes,rate:pinholes/Math.max(1,interior)}});
  console.log('solid blue face pixel audit',viewport,baseStats);assert.ok(baseStats.changed/baseStats.opaque>.22,JSON.stringify(baseStats));assert.equal(baseStats.alphaChanged,0);assert.equal(baseStats.darkChanged,0);assert.ok(baseStats.interior>100000&&baseStats.rate<.001,JSON.stringify(baseStats));
  await page.locator('#custom-photo').scrollIntoViewIfNeeded();await page.locator('#custom-photo').screenshot({path:'/tmp/vanta-review/'+viewport.width+'-solid-blue.png'});
  await page.locator('#zone').selectOption('zone-1');await page.locator('#swatches button').first().click();assert.match(await page.locator('#photo-status').innerText(),/2 coloured areas/);
  await page.locator('#reset-all').click();assert.match(await page.locator('#photo-status').innerText(),/0 coloured areas/);
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  await page.waitForFunction(()=>!document.querySelector('#ride-track').classList.contains('is-motion'),{}, {timeout:6000}).catch(async e=>{console.error('preference state',await page.evaluate(()=>({media:matchMedia('(prefers-reduced-motion: reduce)').matches,motion:document.querySelector('#ride-track').className,button:document.querySelector('#motion-toggle').textContent,sentinel:getComputedStyle(document.querySelector('#motion-preference-sentinel')).animationName})));throw e});
  assert.equal(await page.locator('#ice-contact').isVisible(),false);assert.equal(await page.locator('#hero-photo').isVisible(),true);
  await page.locator('#motion-toggle').click();await page.waitForSelector('#ride-track.is-motion');await page.locator('#motion-toggle').click();await page.waitForFunction(()=>!document.querySelector('#ride-track').classList.contains('is-motion'));
  assert.deepEqual(errors,[]);console.log('PASS actual-photo interaction '+viewport.width+'x'+viewport.height);await page.close();
 }
}finally{await browser.close()}
