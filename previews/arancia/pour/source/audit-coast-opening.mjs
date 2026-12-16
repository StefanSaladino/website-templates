// Independent D3 visual gate: the actual responsive table plate and shader
// at t=0 must agree. This checks pixels, not merely region visibility.
// Run with the browser-tested D2d serving media staged.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const out=resolve(process.argv[2]||'coast-opening-review')
await mkdir(out,{recursive:true})
const route='http://127.0.0.1:8080/previews/arancia/pour/?pour=1&sea=live'
const server=spawn('python3',['templates/oltre-dolomiti/audit/range-server.py'],{cwd:root,stdio:'ignore'})
const delay=ms=>new Promise(r=>setTimeout(r,ms))
let browser
const results=[]
async function inspect(width,height){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  try{
    await page.goto(route)
    await page.waitForSelector('.cellar[data-phase=rest]')
    await page.click('#travel')
    await page.waitForSelector('.table[data-view=served]')
    await page.locator('.served').evaluate(i=>i.decode())
    const name=width+'x'+height
    await page.screenshot({path:resolve(out,name+'-held.png')})
    const proof=await page.evaluate(async()=>{
      const table=document.querySelector('.table'), screen=document.querySelector('.screen')
      const root=document.querySelector('#coast'), img=document.querySelector('.served')
      await root.querySelector('img').decode()
      const b=table.getBoundingClientRect(), r=screen.getBoundingClientRect()
      const box={x:b.left-r.left+b.width*.705882353,y:b.top-r.top+b.width*.834558824,size:b.width}
      root.hidden=false
      // Instantiate a deterministic offline renderer, independently of the
      // controller's reduced-motion instance. Require actual WebGL rendering.
      const camera=makeSea(root,{matches:false},true)
      camera.begin(box);camera.frame(0)
      const glCanvas=root.querySelector('canvas')
      if(glCanvas.hidden||!glCanvas.width||!glCanvas.height)throw Error('No WebGL coastal render; photographic fallback does not qualify')
      const w=glCanvas.width,h=glCanvas.height
      const expected=document.createElement('canvas'),actual=document.createElement('canvas')
      expected.width=actual.width=w;expected.height=actual.height=h
      const ec=expected.getContext('2d',{willReadFrequently:true}),ac=actual.getContext('2d',{willReadFrequently:true})
      const sx=w/root.clientWidth,sy=h/root.clientHeight
      ec.fillStyle='#610e13';ec.fillRect(0,0,w,h)
      ec.drawImage(img,(b.left-r.left)*sx,(b.top-r.top)*sy,b.width*sx,b.height*sy)
      ac.drawImage(glCanvas,0,0)
      const first=glCanvas.toDataURL('image/png').split(',')[1]
      const reference=expected.toDataURL('image/png').split(',')[1]
      // Compare the visible glass interior and upper ice, away from both
      // the source plate feather and the unrelated DOM typography.
      const left=Math.max(0,Math.ceil((b.left-r.left+b.width*.61)*sx))
      const right=Math.min(w,Math.floor((b.left-r.left+b.width*.80)*sx))
      const top=Math.max(0,Math.ceil((b.top-r.top+b.height*.33)*sy))
      const bottom=Math.min(h,Math.floor((b.top-r.top+b.height*.83)*sy))
      if(right<=left||bottom<=top)throw Error('Empty comparison region')
      const a=ec.getImageData(left,top,right-left,bottom-top).data
      const q=ac.getImageData(left,top,right-left,bottom-top).data
      let sum=0,bad=0,peak=0
      for(let i=0;i<a.length;i+=4){
        let max=0
        for(let c=0;c<3;c++){const d=Math.abs(a[i+c]-q[i+c]);sum+=d;max=Math.max(max,d)}
        if(max>15)bad++
        peak=Math.max(peak,max)
      }
      const pixels=a.length/4
      // Also capture actual intermediate shader frames, not just arrival.
      const frames=[]
      for(const t of [.25,.75,1.25,2.0,3.0,5.25]){
        camera.frame(t)
        frames.push({t,png:glCanvas.toDataURL('image/png').split(',')[1]})
      }
      camera.stop()
      return {first,reference,frames,metrics:{width:w,height:h,gate:box,sourceBounds:{x:b.left-r.left,y:b.top-r.top,width:b.width,height:b.height},pixels,meanAbsoluteRGB:sum/(pixels*3),fractionOver15:bad/pixels,maxChannelError:peak,mode:'actual WebGL2'}}
    })
    await writeFile(resolve(out,name+'-shader-first.png'),Buffer.from(proof.first,'base64'))
    await writeFile(resolve(out,name+'-reference.png'),Buffer.from(proof.reference,'base64'))
    for(const frame of proof.frames)await writeFile(resolve(out,name+'-t'+frame.t.toFixed(2)+'.png'),Buffer.from(frame.png,'base64'))
    results.push({viewport:name,...proof.metrics,errors})
    console.log(JSON.stringify(results.at(-1)))
  }finally{await page.close()}
}
try{
  let ready=false
  for(let i=0;i<60;i++){try{if((await fetch(route)).ok){ready=true;break}}catch{}await delay(200)}
  assert(ready,'range server')
  browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  for(const [w,h] of [[1366,768],[390,844],[844,390],[320,568]])await inspect(w,h)
  await writeFile(resolve(out,'registration.json'),JSON.stringify(results,null,2)+'\n')
  for(const result of results){
    assert.deepEqual(result.errors,[])
    assert(result.meanAbsoluteRGB<3.5,'First-frame RGB mismatch: '+result.viewport)
    assert(result.fractionOver15<.025,'Visible glass discontinuity: '+result.viewport)
  }
  console.log('PASS: actual shader opening registration on all four viewports')
}finally{await browser?.close();server.kill()}
