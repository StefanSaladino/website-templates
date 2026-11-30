import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const origin='http://127.0.0.1:4357',url=origin+'/templates/aether-audio/';
const server=spawn('python3',['-m','http.server','4357','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});let browser;
const log=(...x)=>console.log('[AETHER registration]',...x);
const watchdog=setTimeout(()=>{console.error('Registration browser test exceeded 180s');server.kill();process.exit(1)},180000);
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}assert(ready);
 const executablePath=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(existsSync);
 browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
 log('starting viewport',width,height);
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 assert.equal((await page.goto(url,{waitUntil:'domcontentloaded'})).status(),200);
 await page.waitForFunction(()=>document.body.dataset.journeyOwner==='hero'&&document.body.dataset.particleRenderer==='webgl2');
 assert.equal(await page.locator('#product').evaluate(i=>i.naturalWidth),941);
 assert(await page.locator('body').getAttribute('data-particle-warm'));log('renderer ready',width,height);
 const allocations=await page.locator('body').getAttribute('data-particle-allocations');
 await page.evaluate(()=>scrollTo(0,document.querySelector('.form-track').getBoundingClientRect().top+scrollY+innerHeight*.18));
 await page.waitForFunction(()=>document.body.dataset.particlePhase==='absent',{},{timeout:20000});
 log('dissolution finished',width,height);await page.evaluate(()=>scrollTo(0,0));
 await page.waitForFunction(()=>document.body.dataset.particlePhase==='assembled',{},{timeout:20000});
 assert.equal(await page.locator('body').getAttribute('data-particle-allocations'),allocations);
 log('reconstruction finished',width,height);await page.locator('.detail-link').click();await page.locator('.detail-window img').evaluate(i=>i.decode());
 await page.locator('.detail-next').click();await page.locator('.return-form').click();await page.waitForFunction(()=>document.body.dataset.journeyOwner==='hero'&&document.body.dataset.particlePhase==='assembled');
 assert.equal(await page.locator('.return').getAttribute('href'),'../../index.html');
 log('editorial navigation passed',width,height);await page.goto(origin+'/templates/_drafts/aether-audio/?v=A06d#main',{waitUntil:'domcontentloaded'});await page.waitForURL(url+'?v=A06d#main');
 assert.deepEqual(errors,[]);await page.close();log('viewport passed',width,height);
 }
 log('root gallery checks');const page=await browser.newPage();page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(15000);await page.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===origin||u.protocol==='data:'?route.continue():route.abort()});await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});const card=page.locator('[data-template=aether-audio]');assert.equal(await card.count(),1);await card.locator('img').evaluate(i=>i.decode());await card.locator('.card-live-link').click();await page.waitForURL(url);await page.close();
 console.log('PASS permanent route, warmed autonomous particle roundtrip, editorial links and legacy redirect, gallery navigation.');
}catch(e){console.error('Registration check failed:',e);for(const page of browser?.contexts().flatMap(c=>c.pages())||[]){try{console.error('page',page.url(),await page.evaluate(()=>({scrollY,body:{...document.body.dataset},title:document.title})));}catch{}}throw e;}finally{server.kill();await browser?.close();clearTimeout(watchdog)}
