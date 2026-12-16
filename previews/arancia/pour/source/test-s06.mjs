// Verify the checked-in S04/S05 path with a real range-enabled media server.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium,webkit}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const route='http://127.0.0.1:8080/previews/arancia/pour/s04.html'
const out=process.argv[2]
await mkdir(out,{recursive:true})
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const delay=ms=>new Promise(r=>setTimeout(r,ms))
let browser
const reports=[]
async function review(engine,width,height,sea,frames,reduced=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<600,isMobile:width<600,reducedMotion:reduced?'reduce':'no-preference',deviceScaleFactor:1})
  const errors=[],requests=new Map()
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:8080/')){if(r.status()>=400)errors.push(r.status()+' '+r.url());requests.set(r.url(),r.status())}})
  const label=[engine,width,height,sea,reduced?'reduced':frames?'sheets':'video'].join('-')
  const shot=async name=>p.screenshot({path:join(out,label+'-'+name+'.png')})
  const phase=async name=>p.waitForSelector('.cellar[data-phase='+name+']',{timeout:45000})
  const held=async name=>{await phase(name);await p.waitForTimeout(reduced?300:1150);assert.equal(await p.getAttribute('.cellar','data-phase'),name)}
  try{
    await p.goto(route+'?sea='+sea+(frames?'&frames=1':''))
    assert.equal(await p.getAttribute('html','lang'),'en')
    if(!reduced&&width>600&&!frames){
      await p.waitForSelector('main[data-scene=film]')
      await p.waitForSelector('main[data-scene=can]',{timeout:25000})
    }else await p.click('#skip')
    await shot('opening')
    if(width>600&&!reduced)await p.mouse.wheel(0,height*.62)
    else await p.tap('#follow')
    await held('rest')
    assert.equal(await p.getAttribute('.table','data-view'),'still')
    await shot('upright')
    await p.click('button[lang=it]')
    assert.equal(await p.getAttribute('html','lang'),'it')
    assert.match(await p.innerText('#travel'),/Versa/)
    if(width>600)await p.keyboard.press('PageDown')
    else await p.tap('#travel')
    if(!reduced){
      await phase('pour')
      await p.waitForFunction(()=>['pouring','frames'].includes(document.querySelector('.table').dataset.view))
      if(frames)assert.equal(await p.getAttribute('.table','data-view'),'frames')
      console.log('Active renderer',label,await p.getAttribute('.table','data-view'))
      if(!frames&&engine==='chromium'){
        assert.equal(await p.getAttribute('.table','data-view'),'pouring')
        await p.waitForFunction(()=>document.querySelector('#serveFilm').currentTime>.3)
        assert.equal(await p.getAttribute('.table','data-view'),'pouring')
      }
      await p.waitForTimeout(1800)
      await shot('mouth')
      if(width>600){
        await p.mouse.wheel(0,height*1.8)
        await p.keyboard.press('PageDown')
      }else {
        await p.setViewportSize({width:height,height:width})
        await p.waitForTimeout(450)
        await p.setViewportSize({width,height})
      }
      await p.waitForTimeout(1550)
      await shot('contact')
      assert.equal(await p.getAttribute('.cellar','data-phase'),'pour')
      await p.waitForTimeout(1600)
      await shot('fill')
    }
    await held('glass')
    await p.waitForFunction(()=>document.querySelector('.table').dataset.view==='served')
    await p.locator('.served').evaluate(img=>img.decode())
    assert.equal(await p.locator('.served').evaluate(img=>img.naturalWidth),1792)
    assert.equal(await p.locator('#serveFilm').evaluate(v=>v.paused),true)
    assert.equal(await p.locator('#coast').evaluate(c=>c.hidden),true)
    const stats=await p.locator('#serveFilm').evaluate(v=>{
      const q=v.getVideoPlaybackQuality?.()
      return {src:v.currentSrc,t:v.currentTime,width:v.videoWidth,decoded:q?.totalVideoFrames,dropped:q?.droppedVideoFrames}
    })
    await shot('glass')
    assert.match(await p.innerText('#travel'),/mare/)
    await p.click('button[lang=en]')
    await p.click('#travel')
    await p.waitForSelector('#coast:not([hidden])')
    let actual='reduced'
    if(!reduced){
      if(sea==='film'){
        await p.waitForFunction(()=>{const v=document.querySelector('#coast video');return !v.hidden&&v.currentTime>.25&&!v.paused},{},{timeout:18000})
        actual=await p.locator('#coast video').evaluate(v=>v.currentSrc.split('.').pop().split('?')[0])
      }else{
        await p.waitForFunction(()=>!document.querySelector('#coast canvas').hidden)
        actual='webgl'
      }
      await shot('transition')
    }
    await p.waitForFunction(()=>document.querySelector('#coast').getAttribute('aria-hidden')==='false',{},{timeout:45000})
    await shot('coast')
    const end=await p.evaluate(()=>({glassInert:document.querySelector('.cellar').inert,coastInert:document.querySelector('#coast').inert,heading:document.querySelector('#salute').innerText}))
    assert(end.glassInert&&!end.coastInert&&end.heading.trim())
    if(width<600){
      await p.setViewportSize({width:height,height:width})
      await p.waitForTimeout(350)
      assert.equal(await p.getAttribute('#coast','aria-hidden'),'false')
      await shot('rotated-coast')
      await p.setViewportSize({width,height})
    }
    await p.click('#return');await phase('glass')
    assert.equal(await p.getAttribute('.table','data-view'),'served')
    if(!reduced){
      await p.click('#again')
      await phase('pour')
      await p.waitForTimeout(450)
      await p.keyboard.press('Escape')
      await phase('rest')
      assert.equal(await p.getAttribute('.table','data-view'),'still')
    }
    await p.click('#back')
    await p.waitForSelector('main[aria-hidden=false]')
    assert.deepEqual(errors,[])
    const resources=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>({name:r.name.split('/').pop(),transferSize:r.transferSize,encodedBodySize:r.encodedBodySize})))
    reports.push({label,actual,stats,requests:[...requests],resources,errors})
    console.log('PASS',label,actual)
  }catch(e){console.log('FAIL',label,errors);await shot('failure');throw e}finally{await p.close()}
}
try{
  let ok=false
  for(let i=0;i<60;i++){try{if((await fetch(route)).ok){ok=true;break}}catch{}await delay(200)}
  assert(ok,'range server')
  const checks=[]
  async function check(...args){
    try{await review(...args)}catch(err){console.error(err);checks.push(err)}
  }
  // The bundled open-source shell lacks H.264 on some Linux runners.
  // Use the runner's stable Chrome for the required primary decode assertion.
  browser=await chromium.launch({channel:'chrome'})
  await check('chromium',1366,768,'film',false)
  await browser.close()
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  await check('chromium',844,390,'live',true)
  await check('chromium',390,844,'film',true)
  await browser.close();browser=await webkit.launch()
  await check('webkit',1366,768,'film',false)
  await check('webkit',320,568,'film',true,true)
  if(checks.length)throw new AggregateError(checks,'Serving regressions')
}finally{await writeFile(join(out,'full-regression.json'),JSON.stringify(reports,null,2));await browser?.close();server.kill()}
