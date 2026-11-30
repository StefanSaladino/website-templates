import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const origin='http://127.0.0.1:4358',url=origin+'/templates/cadenza-cycling/';
const server=spawn('python3',['-m','http.server','4358','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});let browser;
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}assert(ready);
 browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 assert.equal((await page.goto(url)).status(),200);
 await page.waitForFunction(()=>document.body.dataset.portalState==='bicycle'&&document.body.dataset.speedRenderer==='webgl2');
 assert.equal(await page.locator('#bike').evaluate(i=>i.naturalWidth),1600);
 assert(await page.locator('body').getAttribute('data-speed-warm'));
 const allocations=await page.locator('body').getAttribute('data-speed-allocations');
 await page.evaluate(()=>scrollTo(0,document.querySelector('.ride-track').getBoundingClientRect().top+scrollY+document.querySelector('.ride-stage').clientHeight*1.10));
 await page.waitForFunction(()=>document.body.dataset.speedPhase==='settled',{},{timeout:20000});
 assert(Math.abs((await page.locator('.ride-stage').boundingBox()).y)<=1);
 await page.evaluate(()=>scrollTo(0,0));await page.waitForFunction(()=>document.body.dataset.portalState==='bicycle'&&document.body.dataset.speedPhase==='ready',{},{timeout:20000});
 assert.equal(await page.locator('body').getAttribute('data-speed-allocations'),allocations);
 await page.locator('.hero-foot a').click();await page.waitForFunction(()=>document.body.dataset.portalState==='road');
 await page.locator('.road-links a[href="#craft"]').click();await page.locator('.craft-window img').first().evaluate(i=>i.decode());
 await page.locator('.ride-again').click();await page.waitForFunction(()=>document.body.dataset.portalState==='bicycle');
 assert.equal(await page.locator('.showroom').getAttribute('href'),'../../index.html');
 await page.goto(origin+'/templates/_drafts/cadenza-cycling/?v=C06c#main');await page.waitForURL(url+'?v=C06c#main');
 assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage();await page.goto(origin+'/index.html');const card=page.locator('[data-template=cadenza-cycling]');assert.equal(await card.count(),1);await card.locator('img').evaluate(i=>i.decode());await card.locator('.card-live-link').click();await page.waitForURL(url);await page.close();
 console.log('PASS permanent route, native pinned runway, autonomous warmed lens, return navigation, legacy and gallery links.');
}finally{await browser?.close();server.kill()}
