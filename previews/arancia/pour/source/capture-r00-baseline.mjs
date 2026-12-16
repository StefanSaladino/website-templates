// R00: immutable in-page visual baseline. No edits to site or media.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium,webkit}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const out=resolve(process.argv[2]||'r00-baseline')
await mkdir(out,{recursive:true})
const origin='http://127.0.0.1:8080'
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const engine=process.env.BROWSER==='webkit'?'webkit':'chromium'
let browser
const all=[]
async function capture(w,h,mode){
  const name=engine+'-'+w+'x'+h+'-'+mode,dir=resolve(out,name)
  await mkdir(dir,{recursive:true})
  const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:w<600,isMobile:w<600,recordVideo:{dir,size:{width:w,height:h}}})
  const p=await context.newPage()
  const errors=[],requests=[],notes=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  p.on('request',r=>requests.push(r.url()))
  async function shot(label){
    const state=await p.evaluate(()=>{
      const b=e=>{if(!e)return null;const q=e.getBoundingClientRect();return {x:q.x,y:q.y,w:q.width,h:q.height}}
      const table=document.querySelector('.table'),v=document.querySelector('#serveFilm'),sea=document.querySelector('#seaFilm'),canvas=document.querySelector('#tide')
      return {stamp:performance.now(),phase:document.querySelector('.cellar')?.dataset.phase,view:table?.dataset.view,table:b(table),copy:b(document.querySelector('.ritual')),controls:b(document.querySelector('.second-controls')),serve:{time:v?.currentTime,paused:v?.paused,ready:v?.readyState},coast:{hidden:document.querySelector('#coast')?.hidden,aria:document.querySelector('#coast')?.getAttribute('aria-hidden'),canvas:canvas&&!canvas.hidden,film:sea&&!sea.hidden,time:sea?.currentTime},scrollY:scrollY}
    })
    await p.screenshot({path:resolve(dir,label+'.png')})
    notes.push({label,...state})
  }
  try{
    const q=mode==='fallback'?'?frames=1&sea=film':'?sea=live'
    await p.goto(origin+'/previews/arancia/pour/'+q)
    await p.click('#skip')
    await shot('01-chilled')
    await p.click('#follow')
    await p.waitForSelector('.cellar[data-phase=rest]',{timeout:45000})
    await shot('02-upright')
    await p.click('#travel')
    await p.waitForSelector('.cellar[data-phase=pour]')
    // Wall-clock samples deliberately labelled observed times, not guaranteed
    // source timestamps. Offline frame extraction is a separate baseline.
    const t=Date.now()
    for(const [s,label] of [[.4,'03-lift'],[1.55,'04-tilt'],[2.2,'05-impact'],[4.4,'06-flow'],[6.8,'07-cutoff'],[8.4,'08-withdrawal']]){
      await p.waitForTimeout(Math.max(0,t+s*1000-Date.now()))
      await shot(label)
    }
    await p.waitForSelector('.cellar[data-phase=glass]',{timeout:45000})
    await p.waitForFunction(()=>document.querySelector('.table').dataset.view==='served')
    await shot('09-filled')
    await p.waitForTimeout(1000)
    await p.click('#travel')
    const u=Date.now()
    for(const [s,label] of [[.3,'10-wave-opening'],[1.5,'11-submerge'],[2.4,'12-underwater'],[3.5,'13-emerge']]){
      await p.waitForTimeout(Math.max(0,u+s*1000-Date.now()))
      await shot(label)
    }
    await p.waitForSelector('#coast[aria-hidden=false]',{timeout:45000})
    await shot('14-coast')
    const resources=await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>({url:e.name,bytes:e.transferSize,durationMs:e.duration})))
    all.push({name,viewport:{w,h},requestedMode:mode,notes,resources,requests:[...new Set(requests)],errors})
    await writeFile(resolve(out,'capture-'+engine+'.json'),JSON.stringify(all,null,2)+'\n')
    assert.deepEqual(errors,[])
    console.log('R00 captured',name,'actual serving views', [...new Set(notes.map(n=>n.view))], 'coast', notes.filter(n=>n.label.startsWith('1')).map(n=>[n.label,n.coast.canvas,n.coast.film]))
  }finally{
    const video=p.video()
    await context.close()
    if(video)await video.saveAs(resolve(dir,'full-experience.webm'))
  }
}
try{
  let ready=false
  for(let i=0;i<80;i++){try{if((await fetch(origin+'/previews/arancia/pour/')).ok){ready=true;break}}catch{}await delay(200)}
  assert(ready,'local range server')
  browser=await (engine==='webkit'?webkit:chromium).launch(engine==='chromium'?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{})
  await capture(1366,768,'native')
  await capture(390,844,'fallback')
  await capture(844,390,'fallback')
  await capture(320,568,'fallback')
}finally{await browser?.close();server.kill()}
