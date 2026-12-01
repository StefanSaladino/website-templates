import assert from 'node:assert/strict';import {chromium} from 'playwright';import {spawn} from 'node:child_process';import {fileURLToPath} from 'node:url';import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),origin='http://127.0.0.1:8080',url=origin+'/templates/northline-vanta/';
const server=spawn('python3',['-m','http.server','8080','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
let browser;try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}assert(ready);
 // Full existing actual-photo motion and desktop/mobile suite on canonical URL.
 process.chdir(root);await import('../../templates/northline-vanta/audit/browser.mjs');
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});const card=page.locator('[data-template="northline-vanta"]');assert.equal(await card.count(),1);await card.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>{const i=document.querySelector('[data-template="northline-vanta"] img');return i?.complete&&i.naturalWidth===960&&i.naturalHeight===600});
 await card.locator('.card-live-link').click();await page.waitForURL(url);await page.waitForFunction(()=>!document.querySelector('#take-ice').disabled);
 assert.equal(await page.locator('footer a[href="../../index.html"]').count(),1);
 await page.goto(origin+'/templates/_drafts/northline-vanta/?v=f07n#ride-track');await page.waitForURL(url+'?v=f07n#ride-track');await page.waitForFunction(()=>document.querySelector('#ride-track').dataset.busy==='false');
 assert.deepEqual(errors,[]);console.log('PASS canonical VANTA gallery route, thumbnail, complete simulator, and legacy preview redirect');
}finally{await browser?.close();server.kill();}
