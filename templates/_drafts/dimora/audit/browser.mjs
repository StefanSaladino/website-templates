import {chromium,webkit} from 'playwright';import assert from 'node:assert/strict';import {mkdirSync} from 'node:fs';const dir='templates/_drafts/dimora/',url='http://127.0.0.1:8080/'+dir;mkdirSync(dir+'evidence',{recursive:true});
for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){const b=await engine.launch();try{for(const [width,height] of [[1440,900],[768,1024],[390,844],[320,568],[844,390]]){const p=await b.newPage({viewport:{width,height},reducedMotion:width===320?'reduce':'no-preference'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>document.querySelector('#visual').dataset.view==='approach'&&document.querySelector('#frame-a').naturalWidth>0&&document.querySelector('#visual').dataset.ready==='true');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.screenshot({path:dir+'evidence/'+name+'-'+width+'-opening.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await p.locator('html').getAttribute('lang'),'en');assert.equal(await p.locator('#language,[data-lang],[data-it],[data-en]').count(),0);assert.equal(await p.locator('#view-title').innerText(),'The approach');for(const id of ['porch','interior','living','hearth','interior','porch','exterior','approach']){await p.locator('#neighbors [data-view="'+id+'"]').click();await p.waitForFunction(id=>document.querySelector('#visual').dataset.view===id&&document.querySelector('#visual').dataset.busy==='false'&&document.querySelector('.frame.is-current').naturalWidth>0,id);assert.equal(await p.locator('.frame.is-current').count(),1);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(['living','hearth'].includes(id))await p.screenshot({path:dir+'evidence/'+name+'-'+width+'-'+id+'.png'});}await p.locator('#overview').click();assert.equal(await p.locator('#index-list button').count(),6);await p.keyboard.press('Escape');assert(!(await p.locator('#view-index').isVisible()));await p.locator('#back').click();await p.waitForFunction(()=>document.querySelector('#visual').dataset.view==='exterior');await p.goto(url+'#hearth');await p.waitForFunction(()=>document.querySelector('#visual').dataset.view==='hearth');assert.deepEqual(errors,[]);await p.close();console.log('PASS',name,width,height);}}finally{await b.close();}}
const b=await chromium.launch();try{const p=await b.newPage({reducedMotion:'reduce'});await p.goto(url);await p.route('**/photos/porch.webp',r=>r.abort());await p.locator('#neighbors [data-view="porch"]').click();await p.locator('#error').waitFor({state:'visible'});assert.equal(await p.locator('#visual').getAttribute('data-view'),'approach');assert.equal(await p.locator('.frame.is-current').count(),1);await p.unroute('**/photos/porch.webp');await p.locator('#neighbors [data-view="porch"]').click();await p.waitForFunction(()=>document.querySelector('#visual').dataset.view==='porch');await p.close();console.log('PASS failed photo retains previous view and allows retry');}finally{await b.close();}
// Additional regression: queued navigation, reduced motion, native browser history and complete local attribution.
const extra=await chromium.launch();try{const q=await extra.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await q.goto(url);await q.locator('#overview').click();await q.locator('#index-list [data-view="living"]').click();await q.waitForFunction(()=>document.querySelector('#visual').dataset.view==='living');await q.locator('#neighbors [data-view="hearth"]').click();await q.waitForFunction(()=>document.querySelector('#visual').dataset.view==='hearth');await q.goBack();await q.waitForFunction(()=>document.querySelector('#visual').dataset.view==='living');assert.equal(await q.locator('#credits ul li').count(),6);await q.locator('#credits summary').click();assert(await q.locator('#credits a[href="https://creativecommons.org/licenses/by-sa/3.0/"]').isVisible());await q.close();const n=await extra.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await n.goto(url);assert.equal(await n.locator('main figure').count(),5);assert.equal(await n.locator('html').getAttribute('lang'),'en');assert.equal(await n.locator('#view-title').innerText(),'The approach');assert.equal(await n.locator('#language').count(),0);assert(!(await n.locator('#controls').isVisible()));assert(await n.locator('#frame-a').isVisible());await n.close();console.log('PASS browser history, credits and no-script photo access');}finally{await extra.close();}

// D04: real-photo decoding, repeated view, keyboard focus, rapid requests, and native navigation.
for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){
 const b=await engine.launch();try{
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const settled=id=>p.waitForFunction(id=>document.querySelector('#visual').dataset.view===id&&document.querySelector('#visual').dataset.busy==='false'&&document.querySelector('.is-current').naturalWidth>0,id);
 await p.goto(url);await settled('approach');
 await p.locator('#overview').click();assert.equal(await p.locator('#view-index').getAttribute('aria-modal'),'true');
 assert(await p.locator('#controls').evaluate(e=>e.inert));assert.equal(await p.evaluate(()=>document.activeElement.id),'close-index');
 await p.keyboard.press('Shift+Tab');assert.equal(await p.evaluate(()=>document.activeElement.dataset.view),'hearth');
 await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'close-index');
 await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'overview');assert(!(await p.locator('#controls').evaluate(e=>e.inert)));
 await p.locator('#neighbors [data-view="porch"]').click();await settled('porch');
 await p.locator('.skip').focus();await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'main');assert.equal(new URL(p.url()).hash,'#porch');await settled('porch');
 await p.locator('#overview').click();await p.locator('#index-list [data-view="porch"]').click();await settled('porch');assert.equal(await p.evaluate(()=>document.activeElement.id),'view-title');
 await p.locator('#neighbors [data-view="interior"]').click();await settled('interior');
 await p.goBack();await settled('porch');await p.goForward();await settled('interior');
 await p.route('**/photos/living.webp',async route=>{await new Promise(r=>setTimeout(r,500));await route.continue();});
 await p.locator('#neighbors [data-view="living"]').click();await p.waitForFunction(()=>document.querySelector('#visual').dataset.busy==='true');
 assert.equal(await p.locator('.frame.is-current').count(),1);
 await p.locator('#neighbors [data-view="hearth"]').click();await settled('hearth');assert.equal(new URL(p.url()).hash,'#hearth');
 assert.equal(await p.locator('.frame.is-current').count(),1);
 await p.close();console.log('D04 keyboard, skip, history, rapid navigation and image hold PASS',name);
 }finally{await b.close();}
}

 // D06: opening image must be decoded and painted; actual screenshot pixel checks are separate.
 for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){
  const b=await engine.launch();try{
   for(const [width,height] of [[390,844],[320,568],[1440,900]]){
    const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
    await p.goto(url);await p.waitForFunction(()=>document.querySelector('#visual').dataset.ready==='true');
    const geom=await p.evaluate(()=>{const v=document.querySelector('#visual').getBoundingClientRect(),t=document.querySelector('.view-caption').getBoundingClientRect();return {photoHeight:v.height,photoBottom:v.bottom,captionTop:t.top,overflow:document.documentElement.scrollWidth>innerWidth}});
    assert(!geom.overflow);
    if(width<681){assert(geom.photoHeight>=height*.43);assert(geom.captionTop-geom.photoBottom<24);}
    await p.screenshot({path:dir+'evidence/'+name+'-'+width+'-d06-ready.png'});await p.close();
   }
  }finally{await b.close();}
 }

 // D09 real-image hotspots, actual viewport hit-testing, and reduced-motion behavior.
 for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){
  const b=await engine.launch();try{
   for(const [width,height] of [[1440,900],[390,844]]){
    const page=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#visual').dataset.ready==='true'&&!document.querySelector('#hotspots').hidden);
    for(const target of ['porch','interior','living','hearth']){
     const h=page.locator('#hotspots [data-view="'+target+'"]');
     await h.waitFor({state:'visible'});
     await h.scrollIntoViewIfNeeded();
     const hit=await h.evaluate(e=>{const r=e.getBoundingClientRect(),v=document.querySelector('#visual').getBoundingClientRect();const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {ok:e.contains(top)&&r.x>=v.x&&r.right<=v.right&&r.y>=v.y&&r.bottom<=v.bottom,top:top?.outerHTML?.slice(0,200),marker:{x:r.x,y:r.y,width:r.width,height:r.height},visual:{x:v.x,y:v.y,width:v.width,height:v.height}};});assert(hit.ok,JSON.stringify({engine:name,width,target,...hit}));
     await page.screenshot({path:dir+'evidence/'+name+'-'+width+'-hotspot-'+target+'.png'});
     await h.click();
     await page.waitForFunction(id=>document.querySelector('#visual').dataset.view===id&&document.querySelector('#visual').dataset.busy==='false',target);
    }
    assert.equal(await page.locator('#hotspots button').count(),0);
    assert(await page.locator('#neighbors [data-view="living"]').isVisible());
    assert.equal(await page.locator('.frame.is-current').evaluate(e=>getComputedStyle(e).transform),'none');
    await page.close();
   }
   console.log('PASS real-image anchors, pointer hit testing and reduced motion',name);
  }finally{await b.close();}
 }

 // D10 full, genuine photographic inspection, keyboard/drag and focus restoration.
 for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){
  const b=await engine.launch();try{
   for(const [width,height] of [[1440,900],[390,844],[844,390]]){
    const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
    await p.waitForFunction(()=>document.querySelector('#visual').dataset.ready==='true');
    await p.locator('#inspect-photo').click();
    await p.waitForFunction(()=>document.querySelector('#detail-stage').dataset.ready==='true');
    assert(await p.locator('#photo-detail').evaluate(e=>e.open));
    assert.equal(await p.locator('#detail-image').getAttribute('src'),'photos/approach.webp');
    const box=await p.locator('#detail-stage').boundingBox(),photo=await p.locator('#detail-image').boundingBox();
    assert(photo.width<=box.width+.5&&photo.height<=box.height+.5);
    await p.screenshot({path:dir+'evidence/'+name+'-'+width+'-detail-fit.png'});
    for(let i=0;i<4;i++)await p.locator('#detail-in').click();
    assert.equal(await p.locator('#detail-level').innerText(),'200%');
    await p.locator('#detail-stage').focus();await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowDown');
    const stage=p.locator('#detail-stage');const pos=await stage.evaluate(e=>[Number(e.dataset.panX),Number(e.dataset.panY)]);
    assert(pos.some(n=>n<0));
    if(width===1440){await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+70,box.y+box.height/2+40,{steps:5});await p.mouse.up();assert.notDeepEqual(await stage.evaluate(e=>[Number(e.dataset.panX),Number(e.dataset.panY)]),pos);}
    await p.screenshot({path:dir+'evidence/'+name+'-'+width+'-detail-zoom.png'});
    await p.locator('#detail-reset').click();assert.equal(await p.locator('#detail-level').innerText(),'100%');assert.deepEqual(await stage.evaluate(e=>[Number(e.dataset.panX),Number(e.dataset.panY)]),[0,0]);
    await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('#photo-detail').open&&document.activeElement.id==='inspect-photo');
    assert.equal(new URL(p.url()).hash,'#approach');assert.deepEqual(errors,[]);await p.close();
   }
  }finally{await b.close();}
 }

// D11: layout and actual pointer reachability of every utility at compact widths.
for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){const b=await engine.launch();try{for(const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]){const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});await p.goto(url);await p.waitForFunction(()=>document.querySelector('#visual').dataset.ready==='true');for(const id of ['inspect-photo','overview']){const el=p.locator('#'+id);await el.scrollIntoViewIfNeeded();assert(await el.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),name+' '+width+' '+id);}await p.screenshot({path:dir+'evidence/'+name+'-'+width+'-d11-interface.png'});await p.close();}}finally{await b.close();}}

 // D13 simplified navigation: no numeric chapter UI, one clear next step,
 // explicit hotspot labels, complete destination index, no tiny numbered metadata.
 for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){
  const b=await engine.launch();try{
   for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390]]){
    const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
    await p.goto(url);await p.waitForFunction(()=>document.querySelector('#visual').dataset.ready==='true');
    assert.equal(await p.locator('#view-number,#view-zone,.neighbor-num,.eyebrow,.study-label,.detail-kicker').count(),0);
    assert.equal(await p.locator('.edition').innerText(),'Edith Farnsworth House');
    assert.equal(await p.locator('#neighbors .primary-destination').count(),1);
    assert.equal(await p.locator('#neighbors .primary-destination').getAttribute('data-view'),'porch');
    assert.equal(await p.locator('#neighbors button').count(),2);
    assert.equal(await p.locator('#inspect-photo').innerText(),'View full photo');
    assert.equal(await p.locator('#overview').innerText(),'All viewpoints');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.screenshot({path:dir+'evidence/d13-'+name+'-'+width+'-opening.png'});
    await p.locator('#overview').click();assert.equal(await p.locator('#index-list button').count(),6);
    assert.equal(await p.locator('#index-list [aria-current=true]').getAttribute('data-view'),'approach');
    await p.screenshot({path:dir+'evidence/d13-'+name+'-'+width+'-index.png'});
    await p.keyboard.press('Escape');
    await p.locator('#neighbors .primary-destination').click();
    await p.waitForFunction(()=>document.querySelector('#visual').dataset.view==='porch'&&document.querySelector('#visual').dataset.busy==='false');
    assert.equal(await p.locator('#neighbors .primary-destination').getAttribute('data-view'),'interior');
    await p.close();
   }
   console.log('PASS D13 simplified navigation and chapter-counter removal',name);
  }finally{await b.close();}
 }
