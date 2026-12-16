// Runtime acceptance audit against the exact D2d draft revision.
// Report decoder cadence separately from correctness; software CI is not
// a representative mobile GPU. No source or published assets are changed.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium,webkit}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const route='http://127.0.0.1:8080/previews/arancia/pour/'
const output=resolve(process.argv[2]||'serving-runtime-review')
await mkdir(output,{recursive:true})
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const engine=process.env.BROWSER==='webkit'?'webkit':'chromium'
let browser
const results=[]
const state=p=>p.locator('.cellar').getAttribute('data-phase')
const waitPhase=(p,phase)=>p.waitForSelector('.cellar[data-phase='+phase+']',{timeout:45000})
async function inspect(w,h,frames=false,reduced=false){
  const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference',hasTouch:w<600,isMobile:w<600})
  const errors=[],failures=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.url().startsWith(route.split('/previews/')[0])&&r.status()>=400)failures.push(r.status()+' '+r.url())})
  const name=engine+'-'+w+'x'+h+(frames?'-sheets':'-video')+(reduced?'-reduced':'')
  const table=p.locator('.table')
  try{
    await p.goto(route+'?pour=1'+(frames?'&frames=1':''))
    await waitPhase(p,'rest')
    await p.waitForTimeout(600)
    assert.equal(await table.getAttribute('data-view'),'still')
    assert.equal(await p.locator('#serveFilm').evaluate(v=>v.paused),true)
    const anchor=await p.evaluate(()=>scrollY)
    // Sample only while the shot is active. The native video quality API
    // is advisory on WebKit; don't turn its absence into a false pass.
    await p.evaluate(()=>{
      const v=document.querySelector('#serveFilm'),c=document.querySelector('.cellar'),a=[]
      let last=performance.now(),start=last,active=true
      function tick(now){
        if(!active)return
        if(c.dataset.phase==='pour')a.push([now-last,v.currentTime])
        last=now;requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
      window.servingAudit=()=>{active=false;return {samples:a,elapsed:performance.now()-start,quality:v.getVideoPlaybackQuality?.()??null,mediaTime:v.currentTime}}
    })
    if(w>600&&!reduced){
      // One prolonged wheel gesture: a burst of small events, not
      // separate gestures. The following rest must not be skipped.
      for(let i=0;i<20;i++){await p.mouse.wheel(0,42);await p.waitForTimeout(25)}
    }else await p.click('#travel')
    if(!reduced){
      await waitPhase(p,'pour')
      await p.waitForFunction(()=>['frames','pouring'].includes(document.querySelector('.table').dataset.view))
      // Switching copy while motion runs must not reset the timeline.
      await p.click('button[lang=it]')
      assert.equal(await p.getAttribute('html','lang'),'it')
      assert.equal(await state(p),'pour')
    }
    await waitPhase(p,'glass')
    await p.waitForFunction(()=>document.querySelector('.table').dataset.view==='served')
    const telemetry=await p.evaluate(()=>window.servingAudit())
    await p.waitForTimeout(1200)
    assert.equal(await state(p),'glass')
    assert.equal(await table.getAttribute('data-view'),'served')
    await p.screenshot({path:resolve(output,name+'-glass.png')})
    // Resize while parked; preserve the semantic destination and plate.
    if(!reduced){
      await p.setViewportSize({width:h,height:w})
      await p.waitForTimeout(350)
      assert.equal(await state(p),'glass')
      assert.equal(await table.getAttribute('data-view'),'served')
      await p.screenshot({path:resolve(output,name+'-rotated.png')})
      await p.setViewportSize({width:w,height:h})
      await p.waitForTimeout(350)
    }
    await p.keyboard.press('Escape')
    await waitPhase(p,'rest')
    assert.equal(await table.getAttribute('data-view'),'still')
    if(!reduced){
      // Cancel a second shot halfway through and verify that obsolete
      // decoder/frame callbacks cannot overwrite the upright rest.
      await p.click('#travel')
      await waitPhase(p,'pour')
      await p.waitForTimeout(500)
      await p.keyboard.press('Escape')
      await waitPhase(p,'rest')
      await p.waitForTimeout(1500)
      assert.equal(await table.getAttribute('data-view'),'still')
      assert.equal(await p.locator('#serveFilm').evaluate(v=>v.paused),true)
    }
    await p.click('#back')
    await p.waitForSelector('main[aria-hidden=false]')
    const intervals=telemetry.samples.map(a=>a[0]).sort((a,b)=>a-b)
    const percentile=q=>intervals.length?intervals[Math.min(intervals.length-1,Math.floor(q*intervals.length))]:null
    const resources=await p.evaluate(()=>performance.getEntriesByType('resource').filter(e=>/serving-continuous|serving-last/.test(e.name)).map(e=>({name:e.name.split('/').at(-1),bytes:e.transferSize,ms:e.duration})))
    const result={name,anchor,rafSamples:intervals.length,medianRafMs:percentile(.5),p95RafMs:percentile(.95),longRafIntervals:intervals.filter(x=>x>50).length,decoderQuality:telemetry.quality,mediaTime:telemetry.mediaTime,resources,errors,failures}
    results.push(result)
    console.log(JSON.stringify(result))
    assert.deepEqual(errors,[])
    assert.deepEqual(failures,[])
  }finally{await p.close()}
}
try{
  let ready=false
  for(let i=0;i<60;i++){try{if((await fetch(route)).ok){ready=true;break}}catch{}await delay(200)}
  assert(ready,'range server')
  browser=await (engine==='webkit'?webkit:chromium).launch()
  await inspect(1366,768)
  await inspect(390,844,true)
  await inspect(320,568,true,true)
}finally{
  await writeFile(resolve(output,engine+'-runtime.json'),JSON.stringify(results,null,2)+'\n')
  await browser?.close();server.kill()
}
