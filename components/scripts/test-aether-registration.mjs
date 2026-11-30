import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const origin='http://127.0.0.1:4357',url=origin+'/templates/aether-audio/';
const server=spawn('python3',['-m','http.server','4357','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});let browser;
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}assert(ready);
 const executablePath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(existsSync);
 browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 assert.equal((await page.goto(url)).status(),200);
 await page.waitForFunction(()=>document.body.dataset.journeyOwner==='hero'&&document.body.dataset.particleRenderer==='webgl2');
 assert.equal(await page.locator('#product').evaluate(i=>i.naturalWidth),941);
 assert(await page.locator('body').getAttribute('data-particle-warm'));
 const allocations=await page.locator('body').getAttribute('data-particle-allocations');
 await page.evaluate(()=>scrollTo(0,document.querySelector('.form-track').getBoundingClientRect().top+scrollY+innerHeight*.18));
 await page.waitForFunction(()=>document.body.dataset.particlePhase==='absent',{},{timeout:20000});
 await page.evaluate(()=>scrollTo(0,0));
 await page.waitForFunction(()=>document.body.dataset.particlePhase==='assembled',{},{timeout:20000});
 assert.equal(await page.locator('body').getAttribute('data-particle-allocations'),allocations);
 await page.locator('.detail-link').click();await page.locator('.detail-window img').evaluate(i=>i.decode());
 await page.locator('.detail-next').click();await page.locator('.return-form').click();await page.waitForFunction(()=>document.body.dataset.journeyOwner==='hero'&&document.body.dataset.particlePhase==='assembled');
 assert.equal(await page.locator('.return').getAttribute('href'),'../../index.html');
 await page.goto(origin+'/templates/_drafts/aether-audio/?v=A06d#main');await page.waitForURL(url+'?v=A06d#main');
 assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage();await page.goto(origin+'/index.html');const card=page.locator('[data-template=aether-audio]');assert.equal(await card.count(),1);await card.locator('img').evaluate(i=>i.decode());await card.locator('.card-live-link').click();await page.waitForURL(url);await page.close();
 console.log('PASS permanent route, warmed autonomous particle roundtrip, editorial links and legacy redirect, gallery navigation.');
}finally{await browser?.close();server.kill()}
