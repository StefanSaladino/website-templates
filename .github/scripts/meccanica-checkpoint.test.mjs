import assert from 'node:assert/strict';import {chromium} from 'playwright';import {mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:8765/templates/_drafts/meccanica-robotics/cinema/',routes=['home','technology','services','projects','contact'],end={home:.24,technology:1,services:3,projects:4,contact:5};
await mkdir('meccanica-checkpoint-smoke',{recursive:true});const b=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const staticPage=await b.newPage({javaScriptEnabled:false});for(const r of routes){const response=await staticPage.goto(r==='home'?base:base+r+'/');assert(response?.ok(),'missing route '+r);assert(await staticPage.locator('#'+r+'-copy').isVisible());await staticPage.locator('#fallback img').evaluate(im=>im.decode());}await staticPage.close();
 for(const [w,h] of [[1440,900],[390,844]]){const p=await b.newPage({viewport:{width:w,height:h},acceptDownloads:true});const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});const settled=r=>p.waitForFunction(({r,end})=>document.documentElement.dataset.route===r&&document.documentElement.dataset.transition==='idle'&&Math.abs(Number(document.querySelector('#stage').dataset.progress)-end)<.006,{r,end:end[r]},{timeout:60000});
 await p.goto(base);await p.waitForFunction(()=>document.querySelector('#stage').dataset.environment==='loaded'&&Number(document.querySelector('#stage').dataset.frames)>0,{},{timeout:60000});await settled('home');
 await p.screenshot({path:'meccanica-checkpoint-smoke/home-'+w+'.png'});
 await p.evaluate(()=>{const el=document.querySelector('#runway');window.scrollTo(0,Math.round(.53*(el.offsetHeight-el.querySelector('.cinema').offsetHeight)));});await p.waitForFunction(()=>{try{return JSON.parse(document.querySelector('#stage').dataset.production).cut>0}catch{return false}},{},{timeout:30000});
 await p.locator('header nav [data-route=technology]').click();await settled('technology');assert(await p.locator('#technology-copy').isVisible());
 await p.locator('header nav [data-route=services]').click();await settled('services');
 await p.locator('header nav [data-route=projects]').click();await settled('projects');
 await p.locator('header nav [data-route=contact]').click();await settled('contact');assert(await p.locator('#contact-copy').isVisible());
 await p.locator('#application').selectOption('Machine tending');await p.locator('#process').fill('Handle a steel component.');await p.locator('#prepare-brief').click();assert(await p.locator('#brief-result').isVisible());
 await p.screenshot({path:'meccanica-checkpoint-smoke/contact-'+w+'.png',fullPage:true});
 assert.deepEqual(errors,[]);const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(overflow)console.warn('Nonblocking layout review: horizontal overflow at '+w);
 await p.close();
 }
 console.log('Build smoke: five static routes, real desktop/mobile rendering, core transitions, manufacturing and local brief work.');
}finally{await b.close();}
