// D2d browser gate. Run with the 445-frame serving asset staged.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium,webkit}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const route='http://127.0.0.1:8080/previews/arancia/pour/'
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const delay=ms=>new Promise(r=>setTimeout(r,ms))
let browser
const errors=[]
async function review(width,height,frames,reduced=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<600,isMobile:width<600,reducedMotion:reduced?'reduce':'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:8080/')&&r.status()>=400)errors.push(r.status()+' '+r.url())})
  await p.goto(route+(frames?'?frames=1&sea=film':'?sea=live'))
  await p.click('#skip')
  if(width>600&&!reduced)await p.mouse.wheel(0,height*.62)
  else await p.click('#follow')
  const table=p.locator('.table')
  await p.waitForSelector('.cellar[data-phase=rest]')
  assert.equal(await table.getAttribute('data-view'),'still')
  await p.waitForTimeout(reduced?200:10000)
  assert.equal(await table.getAttribute('data-view'),'still','upright rest may not auto-play')
  await p.click('button[lang=it]')
  assert.equal(await p.getAttribute('html','lang'),'it')
  assert.match(await p.innerText('#travel'),/Versa/)
  if(width>600&&!reduced)await p.mouse.wheel(0,height*.62)
  else await p.click('#travel')
  if(!reduced){
    await p.waitForSelector('.cellar[data-phase=pour]')
    await p.waitForFunction(()=>['pouring','frames'].includes(document.querySelector('.table').dataset.view))
    if(frames)assert.equal(await table.getAttribute('data-view'),'frames')
  }
  await p.waitForSelector('.cellar[data-phase=glass]',{timeout:45000})
  await p.waitForFunction(()=>document.querySelector('.table').dataset.view==='served')
  assert.equal(await p.locator('.served').evaluate(img=>img.naturalWidth),960)
  assert.equal(await p.locator('#serveFilm').evaluate(v=>v.paused),true)
  await p.waitForTimeout(reduced?250:10000)
  assert.equal(await p.getAttribute('.cellar','data-phase'),'glass')
  assert.equal(await table.getAttribute('data-view'),'served')
  await p.click('#travel')
  await p.waitForSelector('#coast[aria-hidden=false]',{timeout:30000})
  assert.equal(await p.locator('#coast').isVisible(),true)
  assert.equal(await p.locator('.cellar').getAttribute('aria-hidden'),'true')
  await p.click('#return')
  await p.waitForSelector('.cellar[data-phase=glass]')
  assert.equal(await table.getAttribute('data-view'),'served')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.cellar[data-phase=rest]')
  assert.equal(await table.getAttribute('data-view'),'still')
  await p.click('#back')
  await p.waitForSelector('main[aria-hidden=false]')
  await p.close()
  console.log('PASS',width,height,frames?'sheets':'video',reduced?'reduced':'normal')
}
try{
  let ready=false
  for(let i=0;i<60;i++){try{if((await fetch(route)).ok){ready=true;break}}catch{}await delay(200)}
  assert(ready,'range server')
  browser=await (process.env.BROWSER==='webkit'?webkit:chromium).launch()
  await review(1366,768,false)
  await review(390,844,true)
  await review(320,568,true,true)
  assert.deepEqual(errors,[])
}finally{await browser?.close();server.kill()}
