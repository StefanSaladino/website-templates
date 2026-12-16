// Optional video renderer for browsers without hardware WebGL 2.
// From templates/arancia run "node source/sea.cjs" with Playwright, Chromium
// and ffmpeg available. The same shader is stepped at a fixed frame rate.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {readFileSync}=require('node:fs')
const {once}=require('node:events')
async function render(browser,w,h,name){
  const page=await browser.newPage({viewport:{width:w,height:h}})
  const source=readFileSync('sea.js','utf8')
  await page.setContent('<meta name="theme-color" content=""><body class="screen" style="margin:0"><img class="served" src="data:image/webp;base64,'+readFileSync('serving-last.webp').toString('base64')+'" hidden><div class="cellar"></div><header></header><div id="coast" style="position:fixed;inset:0"><img src="data:image/jpeg;base64,'+readFileSync('cefalu.jpg').toString('base64')+'" hidden><canvas></canvas></div>')
  await page.evaluate(()=>Promise.all([...document.images].map(n=>n.decode())))
  await page.addScriptTag({content:source})
  await page.evaluate(()=>{
    const root=document.querySelector('#coast')
    const camera=makeSea(root,{matches:false},true)
    camera.begin({x:innerWidth*(innerWidth>innerHeight?.833235294:.693529412),y:innerHeight*(innerWidth>innerHeight?.7944:.44),size:innerHeight*(innerWidth>innerHeight?.88:.47)})
    const canvas=root.querySelector('canvas')
    if(canvas.hidden)throw Error('Rendering requires a WebGL2 context')
    window.shot=t=>{camera.frame(t);return canvas.toDataURL('image/jpeg',.97).split(',')[1]}
  })
  const fps=48
  const child=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-vf','scale=out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','medium','-threads','4','-crf','21','-colorspace','bt709','-movflags','+faststart',name+'.mp4'],{stdio:['pipe','inherit','inherit']})
  const done=once(child,'exit')
  for(let f=0;f<fps*5.375;f++){
    const data=Buffer.from(await page.evaluate(t=>window.shot(t),f/fps),'base64')
    if(!child.stdin.write(data))await once(child.stdin,'drain')
    if(f%fps===0)console.log(name,f/fps)
  }
  child.stdin.end()
  const [status]=await done
  if(status)throw Error('encoder failed')
  await page.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
   await render(browser,576,1152,'swell-tall-d3')
   await render(browser,1152,720,'swell-wide-d3')
 }finally{await browser.close()}
})()
