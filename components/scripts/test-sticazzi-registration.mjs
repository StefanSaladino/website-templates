import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const origin='http://127.0.0.1:4356',url=origin+'/templates/sticazzi-coffee/';
const server=spawn('python3',['-m','http.server','4356','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});let browser;
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}assert(ready);
 browser=await chromium.launch();
 for(const [width,height] of [[1440,900],[390,844]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 assert.equal((await page.goto(url)).status(),200);await page.waitForFunction(()=>document.body.dataset.pouchOwner==='hero');
 await page.locator('.languages a[hreflang=it]').click();await page.waitForURL('**/sticazzi-coffee/it.html?v=N05');assert.equal(await page.locator('html').getAttribute('lang'),'it');
 await page.locator('button[data-roast=filter]').click();await page.waitForFunction(()=>document.querySelector('.roast-word').textContent==='FILTRO');
 await page.locator('.languages a[hreflang=en]').click();await page.waitForURL('**/sticazzi-coffee/index.html?v=N05');assert.equal(await page.locator('html').getAttribute('lang'),'en');
 for(const [file,expected] of [['',''],['it.html','it.html'],['credits.html','credits.html']]){
 await page.goto(origin+'/templates/_drafts/sticazzi-coffee/'+file+'?v=N05#main');await page.waitForURL(url+expected+'?v=N05#main');
 }
 assert.deepEqual(errors,[]);await page.close();
 }
 const page=await browser.newPage();await page.goto(origin+'/index.html');const card=page.locator('[data-template=sticazzi-coffee]');assert.equal(await card.count(),1);await card.locator('.card-live-link').click();await page.waitForURL(url);assert.equal(await page.locator('html').getAttribute('lang'),'en');await page.close();
 console.log('PASS permanent route, bilingual roast selection, legacy links and gallery navigation');
}finally{await browser?.close();server.kill()}
