// Bake the actual full-page R05B shader at representative responsive gates.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {writeFile,mkdir,copyFile} from 'node:fs/promises'
import {join} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const route='http://127.0.0.1:8080/previews/arancia/pour/r05b.html'
const dir=join(root,'previews/arancia/pour')
const out=process.argv[2]
await mkdir(out,{recursive:true})
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
let browser
try{
  for(let i=0;i<60;i++){try{if((await fetch(route)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const gates={}
  for(const [name,width,height] of [['tall',576,1152],['wide',1152,720]]){
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'})
    await p.goto(route+'?pour=1&sea=live')
    await p.waitForSelector('.cellar[data-phase=rest]')
    await p.click('#travel')
    await p.waitForSelector('.cellar[data-phase=glass]')
    const gate=await p.evaluate(async()=>{
      const coast=document.querySelector('#coast'),screen=document.querySelector('.screen')
      await Promise.all([document.querySelector('.served').decode(),document.querySelector('#r04b-macro').decode(),coast.querySelector('img').decode()])
      const b=document.querySelector('.table').getBoundingClientRect(),r=screen.getBoundingClientRect()
      const gate={x:b.left-r.left+b.width*.5,y:b.top-r.top+b.width*.88180149,size:b.width}
      coast.hidden=false
      const camera=makeSea(coast,{matches:false},true)
      camera.begin(gate);camera.frame(0)
      const canvas=coast.querySelector('canvas')
      if(canvas.hidden||canvas.width!==innerWidth||canvas.height!==innerHeight)throw Error('Invalid live render gate')
      window.shot=t=>{camera.frame(t);return canvas.toDataURL('image/png').split(',')[1]}
      return {...gate,width:innerWidth,height:innerHeight}
    })
    gates[name]=gate
    const fps=24,n=129,file=join(dir,`swell-${name}-r05b.mp4`),webm=join(dir,`swell-${name}-r05b.webm`)
    const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','-','-vf','scale=out_color_matrix=bt709,format=yuv420p','-an','-c:v','libx264','-crf','19','-threads','4','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-profile:v','high','-level:v','4.0','-movflags','+faststart',file,'-vf','scale=out_color_matrix=bt709,format=yuv420p','-an','-c:v','libvpx-vp9','-crf','16','-b:v','0','-deadline','good','-cpu-used','3','-row-mt','1','-threads','4','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',webm],{stdio:['pipe','inherit','inherit']})
    const done=once(ff,'exit')
    for(let i=0;i<n;i++){
      const data=Buffer.from(await p.evaluate(t=>window.shot(t),i/fps),'base64')
      if(i===0||i===72||i===128)await writeFile(join(out,`${name}-live-${i}.png`),data)
      if(!ff.stdin.write(data))await once(ff.stdin,'drain')
    }
    ff.stdin.end()
    const [code]=await done;assert.equal(code,0)
    await copyFile(file,join(out,`swell-${name}-r05b.mp4`))
    await copyFile(webm,join(out,`swell-${name}-r05b.webm`))
    await p.close()
    console.log('Rendered',name,gate)
  }
  await writeFile(join(dir,'r05b-film-gates.js'),'window.ARANCIA_R05B_FILM_GATES='+JSON.stringify(gates)+';\n')
  await writeFile(join(out,'film-gates.json'),JSON.stringify(gates,null,2))
  await copyFile(join(dir,'r05b-film-gates.js'),join(out,'r05b-film-gates.js'))
  for(const [width,height] of [[1366,768],[390,844]]){
    const p=await browser.newPage({viewport:{width,height}})
    const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('Browser',m.text())});p.on('response',r=>{if(r.url().includes('swell-'))console.log('Film response',r.status(),r.url())})
    await p.goto(route+'?pour=1&frames=1&sea=film')
    await p.waitForSelector('.cellar[data-phase=rest]')
    await p.click('#travel')
    await p.waitForSelector('.cellar[data-phase=glass]',{timeout:45000})
    await p.click('#travel')
    await p.locator('#r04b-macro').evaluate(img=>img.decode())
    try{
      await p.waitForFunction(()=>{const v=document.querySelector('#coast video');return !v.hidden&&v.currentTime>.25&&!v.paused},{},{timeout:18000})
    }catch(e){
      console.log('Fallback diagnostic',await p.locator('#coast video').evaluate(v=>({src:v.currentSrc,ready:v.readyState,network:v.networkState,paused:v.paused,time:v.currentTime,hidden:v.hidden,error:v.error?.message,h264:v.canPlayType('video/mp4; codecs="avc1.640028"'),vp9:v.canPlayType('video/webm; codecs="vp9"')})))
      throw e
    }
    await p.waitForFunction(()=>document.querySelector('#coast').getAttribute('aria-hidden')==='false',{},{timeout:25000})
    const state=await p.locator('#coast video').evaluate(v=>({src:v.currentSrc,time:v.currentTime,hidden:v.hidden}))
    assert(/swell-(tall|wide)-r05b\.(mp4|webm)/.test(state.src)&&state.time>=5.3&&!state.hidden,JSON.stringify(state))
    await p.click('#return');await p.waitForSelector('.cellar[data-phase=glass]')
    assert.deepEqual(errors,[])
    await p.close()
    console.log('PASS recorded crossing',width,height,state)
  }
}finally{await browser?.close();server.kill()}
