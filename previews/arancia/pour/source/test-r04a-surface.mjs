// Render the actual R04A shader in the full review page, then test navigation.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium,webkit}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const route='http://127.0.0.1:8080/previews/arancia/pour/r04a.html'
const out=process.argv[2]
await mkdir(out,{recursive:true})
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const delay=ms=>new Promise(r=>setTimeout(r,ms))
let browser
try{
  for(let i=0;i<60;i++){try{if((await fetch(route)).ok)break}catch{}await delay(200)}
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const results=[]
  for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568]]){
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[];p.on('pageerror',e=>errors.push(e.message))
    await p.goto(route+'?pour=1&sea=live')
    await p.waitForSelector('.cellar[data-phase=rest]')
    await p.click('#travel')
    await p.waitForSelector('.cellar[data-phase=glass]')
    await p.waitForFunction(()=>document.querySelector('.table').dataset.view==='served')
    const report=await p.evaluate(async()=>{
      const coast=document.querySelector('#coast'),screen=document.querySelector('.screen')
      const image=document.querySelector('.served')
      await Promise.all([image.decode(),coast.querySelector('img').decode()])
      const b=document.querySelector('.table').getBoundingClientRect(),r=screen.getBoundingClientRect()
      const fx=.5,fy=.88180149
      const gate={x:b.left-r.left+b.width*fx,y:b.top-r.top+b.width*fy,size:b.width}
      coast.hidden=false
      const camera=makeSea(coast,{matches:false},true)
      camera.begin(gate);camera.frame(0)
      const canvas=coast.querySelector('canvas')
      assertCanvas()
      function assertCanvas(){if(canvas.hidden||!canvas.width)throw Error('R04A did not create live WebGL canvas')}
      const gl=canvas.getContext('webgl2')
      const pixels=new Uint8Array(canvas.width*canvas.height*4)
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      const reference=document.createElement('canvas'),layer=document.createElement('canvas')
      reference.width=layer.width=canvas.width;reference.height=layer.height=canvas.height
      const cx=reference.getContext('2d'),lc=layer.getContext('2d')
      const sx=canvas.width/coast.clientWidth,sy=canvas.height/coast.clientHeight
      const l=(gate.x-fx*gate.size)*sx,t=(gate.y-fy*gate.size)*sy,w=gate.size*sx,h=gate.size*sy
      lc.drawImage(image,l,t,w,h)
      lc.globalCompositeOperation='destination-in'
      for(const horizontal of [true,false]){
        const grad=horizontal?lc.createLinearGradient(l,0,l+w,0):lc.createLinearGradient(0,t,0,t+h)
        for(const [a,b] of [[0,'transparent'],[.06,'black'],[.94,'black'],[1,'transparent']])grad.addColorStop(a,b)
        lc.fillStyle=grad;lc.fillRect(0,0,canvas.width,canvas.height)
      }
      cx.fillStyle='#610e13';cx.fillRect(0,0,canvas.width,canvas.height);cx.drawImage(layer,0,0)
      const data=cx.getImageData(0,0,canvas.width,canvas.height).data
      let total=0,bad=0,n=0
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
        const a=(y*canvas.width+x)*4,b=((canvas.height-y-1)*canvas.width+x)*4
        for(let c=0;c<3;c++){const d=Math.abs(data[a+c]-pixels[b+c]);total+=d;bad+=d>15;n++}
      }
      window.r04shot=time=>{camera.frame(time);return canvas.toDataURL('image/png').split(',')[1]}
      return {meanRGB:total/n,fractionOver15:bad/n,renderer:gl.getParameter(gl.RENDERER),width:canvas.width,height:canvas.height}
    })
    assert(report.meanRGB<3.5&&report.fractionOver15<.025,JSON.stringify(report))
    for(const t of [0,.45,.85,1.15,1.45,1.75,2.15,2.6,3.12,5.18]){
      const img=await p.evaluate(t=>window.r04shot(t),t)
      await writeFile(join(out,`${width}x${height}-${t.toFixed(2)}.png`),Buffer.from(img,'base64'))
    }
    assert.deepEqual(errors,[])
    results.push({width,height,...report})
    await p.close()
  }
  await writeFile(join(out,'opening-validation.json'),JSON.stringify(results,null,2))
  console.log(JSON.stringify(results))
  // Actual navigation on a new page, not the direct diagnostic frame stepper.
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(route+'?pour=1&frames=1&sea=live')
  await p.waitForSelector('.cellar[data-phase=rest]')
  await p.click('#travel')
  await p.waitForSelector('.cellar[data-phase=glass]',{timeout:45000})
  await p.waitForTimeout(800)
  assert.equal(await p.getAttribute('.cellar','data-phase'),'glass')
  await p.click('#travel')
  await p.waitForSelector('#coast:not([hidden])')
  await p.waitForFunction(()=>!document.querySelector('#coast canvas').hidden)
  await p.waitForFunction(()=>document.querySelector('#coast').getAttribute('aria-hidden')==='false',{},{timeout:45000})
  await p.click('#return')
  await p.waitForSelector('.cellar[data-phase=glass]')
  assert.deepEqual(errors,[])
  await p.close()
  console.log('PASS actual live crossing and return; no automatic advance')
  await browser.close();browser=await webkit.launch()
  const reduced=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'})
  await reduced.goto(route+'?pour=1')
  await reduced.click('#travel');await reduced.waitForSelector('.cellar[data-phase=glass]')
  await reduced.click('#travel')
  await reduced.waitForFunction(()=>document.querySelector('#coast').getAttribute('aria-hidden')==='false')
  await reduced.click('#return');await reduced.waitForSelector('.cellar[data-phase=glass]')
  console.log('PASS WebKit reduced-motion navigation')
}finally{await browser?.close();server.kill()}
