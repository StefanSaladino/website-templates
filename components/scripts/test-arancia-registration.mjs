// Run from components with Playwright browsers installed. The range server
// exercises inline movie playback and seeks in the same way as Pages.
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const origin='http://127.0.0.1:8080', route=origin+'/templates/arancia/'
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const engine=process.env.BROWSER==='webkit'?webkit:chromium
let browser
const errors=[]
async function open(width,height,reduced=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<600,isMobile:width<600,reducedMotion:reduced?'reduce':'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)errors.push(r.url())})
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  return p
}
async function capture(p,name){
  if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'-'+name+'.jpg',quality:90})
}
async function gallery(width,height){
  const p=await open(width,height,true)
  await p.goto(origin+'/index.html')
  const card=p.locator('[data-template="arancia"]')
  assert.equal(await card.count(),1)
  assert.equal(await p.locator('.intro-stats strong').first().innerText(),String(await p.locator('.featured-pick,.template-grid .template-card').count()))
  for(const id of ['minimal','product','creative','experimental','immersive']){
    await p.click('[data-filter="'+id+'"]')
    assert.equal(await card.isVisible(),id!=='minimal')
  }
  await card.scrollIntoViewIfNeeded()
  await card.locator('img').evaluate(img=>img.decode())
  assert.equal(await card.locator('img').evaluate(i=>i.naturalWidth),960)
  await capture(p,'listing'+width)
  assert.deepEqual(await card.locator('a').evaluateAll(links=>links.map(a=>a.href)),[route,route])
  await card.locator(width<500?'.thumb-link':'.card-live-link').click()
  await p.waitForURL(route)
  assert.equal(await p.getAttribute('html','lang'),'en')
  await p.click('button[lang=it]')
  await p.click('#skip')
  await p.click('#follow')
  assert.equal(await p.getAttribute('.table','data-view'),'glass')
  await p.evaluate(()=>document.fonts.ready)
  await capture(p,'reduce'+width)
  assert.match(await p.innerText('#ritual'),/ben fredda/)
  await p.click('#travel')
  await p.waitForSelector('#coast[aria-hidden=false]')
  assert.equal(await p.locator('#shore').evaluate(i=>i.naturalWidth),3315)
  await p.click('#photo')
  assert.match(await p.innerText('#credit'),/CC BY 2.0/)
  await p.click('#dismiss')
  await p.click('#return')
  assert.equal(await p.getAttribute('.table','data-view'),'glass')
  await p.click('#back')
  assert.equal(await p.getAttribute('main','aria-hidden'),'false')
  await p.close()
  console.log('PASS gallery, language, reduced motion, return',width)
}
async function ritual(width,height,frames){
  const p=await open(width,height)
  await p.goto(route+(frames?'?frames=1&sea=film':''))
  await p.waitForSelector('main[data-scene=film]')
  await p.click('#skip')
  await p.click('#follow')
  await p.waitForSelector('.cellar[aria-hidden=false]')
  await p.waitForFunction(()=>['pouring','frames'].includes(document.querySelector('.table').dataset.view))
  if(frames)assert.equal(await p.getAttribute('.table','data-view'),'frames')
  await p.waitForTimeout(2300)
  console.log('Pour player',await p.getAttribute('.table','data-view'),width)
  await capture(p,'pour'+width)
  if(frames)await p.evaluate(()=>scrollBy(0,180))
  else await p.click('#travel')
  await p.waitForSelector('#travel[data-queued]')
  assert.equal(await p.locator('#coast').isVisible(),false)
  await p.waitForFunction(()=>!document.getElementById('coast').hidden)
  assert.equal(await p.getAttribute('.table','data-view'),'glass')
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.closing')).opacity),'0')
  await p.waitForSelector('#coast[aria-hidden=false]')
  await capture(p,'coast'+width)
  assert.match(await p.innerText('#salute'),/From Sicily/)
  await p.click('#return')
  await p.waitForTimeout(450)
  await capture(p,'glass'+width)
  await p.click('#again')
  await p.waitForSelector('.cellar[aria-hidden=true]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('main[aria-hidden=false]')
  await p.close()
  console.log('PASS pour, queue, coast, replay and escape',width)
}
try{
  let ready=false
  for(let i=0;i<60;i++){
    try{if((await fetch(route)).ok){ready=true;break}}catch{}
    await new Promise(r=>setTimeout(r,200))
  }
  assert(ready,'local server')
  browser=await engine.launch({executablePath:process.env.BROWSER_PATH})
  for(const [w,h] of [[320,568],[393,852],[1440,900]])await gallery(w,h)
  await Promise.all([ritual(1366,768,false),ritual(390,844,true)])
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  server.kill()
}
