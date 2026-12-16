// Bake the actual S05 WebGL shader on both responsive layouts, offline.
// No network server, public pages or device-specific media are required.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
const require=createRequire(new URL('../../../../components/package.json',import.meta.url))
const {chromium}=require('playwright')
const root=fileURLToPath(new URL('../../../../',import.meta.url))
const dir=join(root,'previews/arancia/pour')
const route=pathToFileURL(join(dir,'s04.html')).href
const out=process.argv[2]
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const gates={}
  for(const [name,width,height] of [['tall',576,1152],['wide',1152,720]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'})
    page.on('pageerror',e=>console.error('Page',e))
    page.on('console',e=>{if(e.type()==='warning')console.log(e.text().slice(0,250))})
    await page.goto(route+'?pour=1&sea=live')
    await page.waitForSelector('.cellar[data-phase=rest]')
    await page.click('#travel')
    await page.waitForSelector('.cellar[data-phase=glass]')
    const gate=await page.evaluate(async()=>{
      const coast=document.querySelector('#coast'),screen=document.querySelector('.screen')
      await Promise.all([document.fonts.ready,document.querySelector('.served').decode(),coast.querySelector('img').decode()])
      const b=document.querySelector('.table').getBoundingClientRect(),r=screen.getBoundingClientRect()
      const gate={x:b.left-r.left+b.width*.5,y:b.top-r.top+b.width*0.907949585,size:b.width}
      coast.hidden=false
      const camera=makeSea(coast,{matches:false},true)
      camera.begin(gate);camera.frame(0)
      const canvas=coast.querySelector('canvas')
      if(canvas.hidden||canvas.width!==innerWidth||canvas.height!==innerHeight)throw Error('Invalid live render gate')
      window.shot=t=>{camera.frame(t);return canvas.toDataURL('image/png').split(',')[1]}
      return {...gate,width:innerWidth,height:innerHeight}
    })
    gates[name]=gate
    const fps=30,n=162,file=join(dir,'s05-'+name+'.mp4'),webm=join(dir,'s05-'+name+'.webm')
    const color=['-vf','scale=out_color_matrix=bt709,format=yuv420p','-an','-threads','3','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709']
    const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','-',...color,'-c:v','libx264','-crf','18','-profile:v','high','-level:v','4.0','-movflags','+faststart',file,...color,'-c:v','libvpx-vp9','-crf','18','-b:v','0','-deadline','good','-cpu-used','4','-row-mt','1',webm],{stdio:['pipe','inherit','inherit']})
    const done=once(ff,'exit')
    for(let i=0;i<n;i++){
      const data=Buffer.from(await page.evaluate(t=>window.shot(t),i/fps),'base64')
      if([0,16,31,49,62,77,98,142,161].includes(i))await writeFile(join(out,name+'-'+i+'.png'),data)
      if(!ff.stdin.write(data))await once(ff.stdin,'drain')
    }
    ff.stdin.end()
    if((await done)[0])throw Error('Encoding failed')
    await page.close()
    console.log('Rendered',name,gate)
  }
  await writeFile(join(dir,'s05-gates.js'),'window.ARANCIA_S05_GATES='+JSON.stringify(gates)+';\n')
}finally{await browser.close()}
