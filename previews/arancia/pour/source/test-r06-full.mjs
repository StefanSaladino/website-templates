// R06 integrated regression; use exact staged R05B artifact, not regenerated assets.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium,webkit}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const route='http://127.0.0.1:8080/previews/arancia/pour/r05b.html'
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
  const held=async name=>{await phase(name);await p.waitForTimeout(reduced?250:10000);assert.equal(await p.getAttribute('.cellar','data-phase'),name)}
  try{
    await p.goto(route+'?sea='+sea+(frames?'&frames=1':''))
    await p.click('#skip')
    await shot('opening')
    if(width>600&&!reduced)await p.mouse.wheel(0,height*.62)
    else await p.click('#follow')
    await held('rest')
    assert.equal(await p.getAttribute('.table','data-view'),'still')
    await shot('upright')
    await p.click('button[lang=it]')
    assert.equal(await p.getAttribute('html','lang'),'it')
    assert.match(await p.innerText('#travel'),/Versa/)
    await p.click('#travel')
    if(!reduced){
      await phase('pour')
      await p.waitForFunction(()=>['pouring','frames'].includes(document.querySelector('.table').dataset.view))
      if(frames)assert.equal(await p.getAttribute('.table','data-view'),'frames')
    }
    await held('glass')
    await p.waitForFunction(()=>document.querySelector('.table').dataset.view==='served')
    await p.locator('#r04b-macro').evaluate(img=>img.decode())
    assert.equal(await p.locator('.served').evaluate(img=>img.naturalWidth),512)
    assert.equal(await p.locator('#serveFilm').evaluate(v=>v.paused),true)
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
    await p.click('#back')
    await p.waitForSelector('main[aria-hidden=false]')
    assert.deepEqual(errors,[])
    const resources=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>({name:r.name.split('/').pop(),transferSize:r.transferSize,encodedBodySize:r.encodedBodySize})))
    reports.push({label,actual,requests:[...requests],resources,errors})
    console.log('PASS',label,actual)
  }finally{await p.close()}
}
try{
  let ok=false
  for(let i=0;i<60;i++){try{if((await fetch(route)).ok){ok=true;break}}catch{}await delay(200)}
  assert(ok,'range server')
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  await review('chromium',1366,768,'live',true)
  await review('chromium',390,844,'film',true)
  await browser.close();browser=await webkit.launch()
  await review('webkit',1366,768,'film',false)
  await review('webkit',320,568,'film',true,true)
}finally{await writeFile(join(out,'full-regression.json'),JSON.stringify(reports,null,2));await browser?.close();server.kill()}
