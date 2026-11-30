import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdirSync,writeFileSync} from 'node:fs';
const evidence='templates/_drafts/northline-vanta/audit/captures';mkdirSync(evidence,{recursive:true});
const browser=await chromium.launch({headless:true});
try{for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
 const dpr=viewport.width<=844?3:2;const page=await browser.newPage({viewport,deviceScaleFactor:dpr});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/templates/_drafts/northline-vanta/',{waitUntil:'networkidle'});
 await page.waitForFunction(()=>!document.querySelector('#take-ice').disabled);assert.equal(await page.locator('#customize').isVisible(),true);assert.equal(await page.locator('#ride-track').isVisible(),false);assert.equal(await page.locator('#zone-tiles button').count(),9);
 assert.equal(await page.locator('#ride-track').getAttribute('data-side-views'),'ready');const size=viewport.width+'x'+viewport.height+'-dpr'+dpr;
 // Compare the actual loaded source to the rendered canvas; no source asset
 // rewriting. The pixel comparison is in native source coordinates.
 const quality=await page.locator('#custom-photo').evaluate(async c=>{
  const src=new Image();src.src='assets/preview/front-pair.png';await src.decode();
  const ref=document.createElement('canvas');ref.width=src.naturalWidth;ref.height=src.naturalHeight;const ctx=ref.getContext('2d');ctx.drawImage(src,0,0);
  const a=ctx.getImageData(0,0,ref.width,ref.height).data,b=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let before=0,after=0,partialBefore=0,partialAfter=0,changed=0,interior=0,interiorChanged=0;
  for(let i=0;i<a.length;i+=4){const x=a[i+3],y=b[i+3];before+=x;after+=y;if(x>0&&x<255)partialBefore++;if(y>0&&y<255)partialAfter++;if(x!==y)changed++;if(x===255&&y===255){interior++;if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])interiorChanged++;}}
  const bounds=c.getBoundingClientRect();return {before,after,partialBefore,partialAfter,changed,interior,interiorChanged,areaDrift:Math.abs(after-before)/before,ratio:bounds.width/bounds.height,width:bounds.width,height:bounds.height,native:[c.width,c.height]};
 });
 assert.deepEqual(quality.native,[1250,1250]);assert.ok(quality.partialAfter>quality.partialBefore*3,JSON.stringify(quality));assert.ok(quality.areaDrift<.001,JSON.stringify(quality));assert.equal(quality.interiorChanged,0);assert.ok(quality.interior>500000);assert.ok(Math.abs(quality.ratio-1)<.005);
 writeFileSync(evidence+'/edge-'+size+'.json',JSON.stringify(quality,null,2));await page.locator('.photo-panel').screenshot({path:evidence+'/original-'+size+'.png'});console.log('EDGE QA',size,JSON.stringify(quality));

 const paint=async(zone,hex)=>{await page.locator('#zone').selectOption(zone,{force:true});await page.locator('#hex').fill(hex);await page.locator('#apply').click()};
 // Use the visible zone buttons, not hidden select controls.
 const pick=async(name,hex)=>{await page.locator('#zone-tiles button').getByText(name,{exact:true}).click();await page.locator('#hex').fill(hex);await page.locator('#apply').click()};
 await pick('Main face / base colour','#171717');await page.locator('.photo-panel').screenshot({path:evidence+'/black-'+size+'.png'});await page.locator('#reset-all').click();
 await pick('Main face / base colour','#174ba5');await pick('NORTHLINE lettering','#ffffff');await pick('VANTA lettering','#c9a24b');assert.match(await page.locator('#photo-status').innerText(),/3 coloured areas/);
 await page.locator('.photo-panel').screenshot({path:evidence+'/blue-'+size+'.png'});
 const pixels=await page.locator('#custom-photo').evaluate(c=>{const ctx=c.getContext('2d'),d=ctx.getImageData(180,228,84,337).data;let white=0,blue=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>200&&Math.min(d[i],d[i+1],d[i+2])>225)white++;if(d[i+3]>200&&d[i+2]-d[i]>55)blue++;}return {white,blue}});assert.ok(pixels.white>1500&&pixels.blue>5000,JSON.stringify(pixels));
 await page.locator('#take-ice').click();await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.iceTexture==='ready'&&document.querySelector('#ride-track').dataset.stance==='standing');await page.locator('#hero-stage').screenshot({path:evidence+'/rink-'+size+'.png'});
 const command=id=>page.locator('[data-command="'+id+'"]').click();
 const wait=()=>page.waitForFunction(()=>document.querySelector('#ride-track').dataset.busy==='false',{},{timeout:10000});
 await command('slide-left');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='drop');assert.equal(await page.locator('#ice-spray').isVisible(),false);
 await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='slide-left'&&Number(document.querySelector('#ride-track').dataset.pushLoad)>.99);await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.sprayStrength>.45&&!document.querySelector('#ice-spray').hidden);await wait();assert.equal(await page.locator('#ride-track').getAttribute('data-stance'),'butterfly');
 await command('slide-right');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='slide-right');await wait();
 await command('shuffle-left');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.movement==='recovery');await wait();assert.equal(await page.locator('#ride-track').getAttribute('data-stance'),'standing');
 await command('reset');await wait();
 const bounds=await page.locator('#hero-stage').evaluate(e=>({w:e.getBoundingClientRect().width,viewport:innerWidth}));assert.ok(bounds.w/bounds.viewport>.94,JSON.stringify(bounds));
 const profileQuality=await page.evaluate(()=>{return ['left','right'].map(side=>{const c=document.querySelector('#side-'+side),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let blue=0,gold=0,dark=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<224)continue;if(d[i+2]-d[i]>55&&d[i+2]>100)blue++;if(d[i]-d[i+2]>50&&d[i]>120)gold++;if(Math.max(d[i],d[i+1],d[i+2])<70)dark++;}return {side,blue,gold,dark,width:c.width,height:c.height}})});
 assert.ok(profileQuality.every(x=>x.blue>20000&&x.dark>10000),JSON.stringify(profileQuality));assert.ok(profileQuality[0].gold>200,JSON.stringify(profileQuality));console.log('SIDE QA',size,JSON.stringify(profileQuality)); 
 const samples=async side=>{await page.waitForFunction(side=>Number(document.querySelector('#pad-'+side).dataset.viewMix)>.98,side);const q=await page.evaluate(side=>{const s=document.querySelector('#side-'+side),f=document.querySelector('#pad-'+side),t=document.querySelector('#ride-track'),other=side==='left'?'right':'left',stage=document.querySelector('#hero-stage').getBoundingClientRect();return {opacity:+s.style.opacity,front:+f.style.opacity,other:+document.querySelector('#pad-'+other).dataset.viewMix,contact:+s.dataset.contactY,ground:+t.dataset.ground,bounds:s.dataset.bounds.split(',').map(Number),stage:[stage.width,stage.height],ratio:parseFloat(s.style.width)/parseFloat(s.style.height),native:s.width/s.height,visible:!s.hidden}},side);assert.ok(q.opacity>.98&&q.front<.02&&q.other===0&&q.visible,JSON.stringify(q));assert.ok(Math.abs(q.contact-q.ground)<.01&&Math.abs(q.ratio-q.native)<.00001,JSON.stringify(q));assert.ok(q.bounds[0]>=-.1&&q.bounds[2]<=q.stage[0]+.1&&q.bounds[1]>=-.1&&q.bounds[3]<=q.stage[1]+.1,JSON.stringify(q));};
 await command('tpush-left');await page.waitForFunction(()=>{const t=document.querySelector('#ride-track');return t.dataset.movement==='tpush-left'&&t.dataset.action==='open'});await samples('left');
 await page.waitForFunction(()=>{const t=document.querySelector('#ride-track');return t.dataset.action==='drive'&&t.dataset.pushSide==='right'&&Number(t.dataset.sprayStrength)>.45});
 await page.waitForFunction(()=>{const t=document.querySelector('#ride-track');return t.dataset.action==='brake'&&t.dataset.pushSide==='left'&&Number(t.dataset.sprayStrength)>.3});await wait();
 const left=Number(await page.locator('#ride-track').getAttribute('data-position'));await command('tpush-right');await samples('right');await wait();assert.equal(await page.locator('#side-right').isVisible(),false);const right=Number(await page.locator('#ride-track').getAttribute('data-position'));assert.ok(right-left>.7,JSON.stringify({left,right}));
 await command('reset');await wait();await command('full');await wait();assert.equal(await page.locator('#ride-track').getAttribute('data-stance'),'butterfly');
 await page.locator('header [data-panel="construction"]').click();for(const name of ['front-pair','front-and-side','side-profile','rear-pair','knee-block','strap-detail']){await page.locator('[data-view-select="'+name+'"]').click();const article=page.locator('[data-view="'+name+'"]');assert.equal(await article.isVisible(),true);const img=article.locator('img');if(await img.count()){await img.evaluate(e=>e.decode());assert.ok(await img.evaluate(e=>e.naturalWidth>0&&e.getBoundingClientRect().height>20&&e.getBoundingClientRect().width>20));}}
 await page.locator('header [data-panel="customize"]').click();assert.match(await page.locator('#photo-status').innerText(),/3 coloured areas/);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#take-ice').disabled);assert.match(await page.locator('#photo-status').innerText(),/3 coloured areas/);
 await page.locator('#take-ice').click();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('[data-command="full"]').disabled);assert.equal(await page.locator('#hero-photo').isVisible(),true);
 assert.deepEqual(errors,[]);console.log('PASS studio, stateful ice, nine zones, six views '+viewport.width+'x'+viewport.height);await page.close();
}}finally{await browser.close()}
