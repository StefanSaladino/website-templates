import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),origin='http://127.0.0.1:8080',url=origin+'/templates/oltre-dolomiti/';
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'});
let browser;
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,200))}assert(ready);
 for(const name of ["o15-mobile-footer.mjs","o14-startup.mjs","autoplay-browser.mjs","all-chapters-browser.mjs","score-browser.mjs","browser.mjs","o13-accessibility.mjs"]){console.log('CANONICAL REGRESSION',name);execFileSync(process.execPath,['templates/oltre-dolomiti/audit/'+name],{cwd:root,stdio:'inherit',timeout:300000});}
 browser=await chromium.launch({headless:true});
 for(const width of [320,390,1440]){
  const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});const card=p.locator('[data-template="oltre-dolomiti"]');assert.equal(await card.count(),1);await card.scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>{const i=document.querySelector('[data-template="oltre-dolomiti"] img');return i?.complete&&i.naturalWidth===960&&i.naturalHeight===600});
  await card.locator('.card-live-link').click();await p.waitForURL(url);
  assert.equal(await p.locator('#apertura h1').innerText(),'OLTRE.');assert.equal(await p.locator('.scene').count(),5);
  assert.equal(await p.locator('.film-stage').isVisible(),false);
  await p.locator('#credits .credits-gallery').click();await p.waitForURL(origin+'/index.html');
  await p.goto(origin+'/templates/_drafts/oltre-dolomiti/?v=o15a#vetta');await p.waitForURL(url+'?v=o15a#vetta');
  assert.deepEqual(errors,[]);await p.close();console.log('GALLERY ROUTE PASS',width);
 }
}finally{await browser?.close();server.kill();}
