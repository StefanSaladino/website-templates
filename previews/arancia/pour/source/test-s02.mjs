import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium,webkit}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const route='http://127.0.0.1:8080/previews/arancia/pour/s02.html'
const out=process.argv[2]
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const delay=ms=>new Promise(r=>setTimeout(r,ms))
let browser
const report=[]
try{
  let ready=false
  for(let i=0;i<50;i++){try{if((await fetch(route)).ok){ready=true;break}}catch{}await delay(200)}
  assert(ready,'range server failed')
  for(const [engine,config] of [['chromium',chromium],['webkit',webkit]]){
    browser=await config.launch()
    for(const [width,height] of [[1366,768],[390,844]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<600})
      const errors=[];p.on('pageerror',e=>errors.push(e.message))
      await p.goto(route)
      const phase=()=>p.getAttribute('main','data-phase')
      await p.waitForSelector('main[data-phase=rest]')
      await p.locator('#hold').evaluate(img=>img.decode())
      await p.screenshot({path:join(out,`${engine}-${width}-rest.png`)})
      await p.mouse.wheel(0,300)
      await p.waitForSelector('main[data-phase=pour]')
      await p.waitForFunction(()=>{const v=document.querySelector('video');return !v.hidden&&v.currentTime>.15&&!v.paused},{},{timeout:18000})
      for(let i=0;i<4;i++){await p.mouse.wheel(0,400);await delay(180)}
      assert.equal(await phase(),'pour')
      await p.waitForFunction(()=>document.querySelector('video').currentTime>2.65)
      await p.screenshot({path:join(out,`${engine}-${width}-follow.png`)})
      await p.waitForSelector('main[data-phase=glass]',{timeout:25000})
      await p.locator('#hold').evaluate(img=>img.decode())
      await p.waitForTimeout(500)
      assert.equal(await phase(),'glass')
      await p.screenshot({path:join(out,`${engine}-${width}-glass.png`)})
      await p.mouse.wheel(0,300)
      await p.waitForSelector('main[data-phase=sicilia]')
      assert.deepEqual(errors,[])
      report.push({engine,width,height,actual:await p.locator('video').evaluate(v=>({src:v.currentSrc,duration:v.duration})),status:'pass'})
      await p.close()
    }
    const p=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'})
    await p.goto(route);await p.click('#advance')
    await p.waitForSelector('main[data-phase=glass]')
    await p.waitForTimeout(500)
    await p.click('#advance');await p.waitForSelector('main[data-phase=sicilia]')
    report.push({engine,mode:'reduced',status:'pass'})
    await p.close();await browser.close();browser=null
  }
}finally{await writeFile(join(out,'browser-results.json'),JSON.stringify(report,null,2));await browser?.close();server.kill()}
