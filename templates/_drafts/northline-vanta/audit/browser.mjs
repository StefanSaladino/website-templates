import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
 const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/templates/_drafts/northline-vanta/',{waitUntil:'networkidle'});
 await page.waitForFunction(()=>!document.querySelector('#take-ice').disabled);assert.equal(await page.locator('#customize').isVisible(),true);assert.equal(await page.locator('#ride-track').isVisible(),false);assert.equal(await page.locator('#zone-tiles button').count(),9);
 const paint=async(zone,hex)=>{await page.locator('#zone').selectOption(zone,{force:true});await page.locator('#hex').fill(hex);await page.locator('#apply').click()};
 // Use the visible zone buttons, not hidden select controls.
 const pick=async(name,hex)=>{await page.locator('#zone-tiles button').getByText(name,{exact:true}).click();await page.locator('#hex').fill(hex);await page.locator('#apply').click()};
 await pick('Main face / base colour','#174ba5');await pick('NORTHLINE lettering','#ffffff');await pick('VANTA lettering','#c9a24b');assert.match(await page.locator('#photo-status').innerText(),/3 coloured areas/);
 const pixels=await page.locator('#custom-photo').evaluate(c=>{const ctx=c.getContext('2d'),d=ctx.getImageData(180,228,84,337).data;let white=0,blue=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>200&&Math.min(d[i],d[i+1],d[i+2])>225)white++;if(d[i+3]>200&&d[i+2]-d[i]>55)blue++;}return {white,blue}});assert.ok(pixels.white>1500&&pixels.blue>5000,JSON.stringify(pixels));
 await page.locator('#take-ice').click();await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.iceTexture==='ready'&&document.querySelector('#ride-track').dataset.stance==='standing');
 const command=id=>page.locator('[data-command="'+id+'"]').click();
 const wait=()=>page.waitForFunction(()=>document.querySelector('#ride-track').dataset.busy==='false',{},{timeout:10000});
 await command('slide-left');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='drop');assert.equal(await page.locator('#ice-spray').isVisible(),false);
 await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='slide-left'&&Number(document.querySelector('#ride-track').dataset.pushLoad)>.99);await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.sprayStrength>.45&&!document.querySelector('#ice-spray').hidden);await wait();assert.equal(await page.locator('#ride-track').getAttribute('data-stance'),'butterfly');
 await command('slide-right');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='slide-right');await wait();
 await command('shuffle-left');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='recovery');await wait();assert.equal(await page.locator('#ride-track').getAttribute('data-stance'),'standing');
 await command('reset');await wait();
 const bounds=await page.locator('#hero-stage').evaluate(e=>({w:e.getBoundingClientRect().width,viewport:innerWidth}));assert.ok(bounds.w/bounds.viewport>.94,JSON.stringify(bounds));
 await command('tpush-left');await page.waitForFunction(()=>{const t=document.querySelector('#ride-track');return t.dataset.movement==='tpush-left'&&t.dataset.action==='open'});
 await page.waitForFunction(()=>{const t=document.querySelector('#ride-track');return t.dataset.action==='drive'&&t.dataset.pushSide==='right'&&Number(t.dataset.sprayStrength)>.45});
 await page.waitForFunction(()=>{const t=document.querySelector('#ride-track');return t.dataset.action==='brake'&&t.dataset.pushSide==='left'&&Number(t.dataset.sprayStrength)>.3});await wait();
 const left=Number(await page.locator('#ride-track').getAttribute('data-position'));await command('tpush-right');await wait();const right=Number(await page.locator('#ride-track').getAttribute('data-position'));assert.ok(right-left>.7);
 await command('reset');await wait();await command('full');await wait();assert.equal(await page.locator('#ride-track').getAttribute('data-stance'),'butterfly');
 await page.locator('header [data-panel="construction"]').click();for(const name of ['front-pair','front-and-side','side-profile','rear-pair','knee-block','strap-detail']){await page.locator('[data-view-select="'+name+'"]').click();const article=page.locator('[data-view="'+name+'"]');assert.equal(await article.isVisible(),true);const img=article.locator('img');if(await img.count()){await img.evaluate(e=>e.decode());assert.ok(await img.evaluate(e=>e.naturalWidth>0&&e.getBoundingClientRect().height>20&&e.getBoundingClientRect().width>20));}}
 await page.locator('header [data-panel="customize"]').click();assert.match(await page.locator('#photo-status').innerText(),/3 coloured areas/);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#take-ice').disabled);assert.match(await page.locator('#photo-status').innerText(),/3 coloured areas/);
 await page.locator('#take-ice').click();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('[data-command="full"]').disabled);assert.equal(await page.locator('#hero-photo').isVisible(),true);
 assert.deepEqual(errors,[]);console.log('PASS studio, stateful ice, nine zones, six views '+viewport.width+'x'+viewport.height);await page.close();
}}finally{await browser.close()}
