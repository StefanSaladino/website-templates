// Isolated checkpoint renderer of the existing coast shader with a measured
// glass plate. Never writes to the published template directory.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const out=path.resolve(process.argv[2]),root=path.resolve(process.argv[3])
const reg=JSON.parse(fs.readFileSync(path.join(out,'registration.json'),'utf8'))
let shader=fs.readFileSync(path.join(root,'sea.js'),'utf8')
const factor=reg.width_factor.toFixed(8)
const changes=[
 ['float radius=.201-.036*clamp(p.y,-.6,0.);','float radius=('+factor+')*(.201-.036*clamp(p.y,-.6,0.));'],
 ['float glassRadius=.2-.036*clamp(occluder.y,-.6,0.);','float glassRadius=('+factor+')*(.2-.036*clamp(occluder.y,-.6,0.));'],
 ['mix(.203*gate.z,.128,launch)','mix(.203*'+factor+'*gate.z,.128,launch)'],
 ['S(.17,.091,abs(p.x))','S(.17*'+factor+',.091*'+factor+',abs(p.x))']
]
for(const [a,b] of changes){if(!shader.includes(a))throw Error('Unmatched shader anchor '+a);shader=shader.replace(a,b)}
fs.writeFileSync(path.join(out,'review-shader.js'),shader)
const uri=(p,mime)=>'data:'+mime+';base64,'+fs.readFileSync(p).toString('base64')
;(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 for(const [name,w,h,gx,gy,scale] of [['square',640,640,.5,.83456,1],['desktop',960,600,.72,.7944,.88],['mobile',420,840,.5,.44,.47]]){
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1})
 const errors=[];page.on('pageerror',e=>errors.push(String(e)))
 await page.setContent('<meta name="theme-color" content=""><body class="screen" style="margin:0"><img class="glass" src="'+uri(path.join(out,'registered-plate.png'),'image/png')+'" hidden><header></header><div id="coast" style="position:fixed;inset:0"><img src="'+uri(path.join(root,'cefalu.jpg'),'image/jpeg')+'" hidden><canvas></canvas></div>')
 await page.evaluate(()=>Promise.all([...document.images].map(n=>n.decode())))
 await page.addScriptTag({content:shader})
 await page.evaluate(({gx,gy,scale})=>{
 const root=document.querySelector('#coast'),camera=makeSea(root,{matches:false},true)
 camera.begin({x:innerWidth*gx,y:innerHeight*gy,size:innerHeight*scale})
 const canvas=root.querySelector('canvas')
 if(canvas.hidden)throw Error('WebGL unavailable')
 window.shot=t=>{camera.frame(t);return canvas.toDataURL('image/png').split(',')[1]}
 },{gx,gy,scale})
 for(const t of [0,.3,.8,1.2,2.5,4,5.375]){
 const bytes=Buffer.from(await page.evaluate(t=>window.shot(t),t),'base64')
 if(bytes.length<1000)throw Error('Blank canvas')
 fs.writeFileSync(path.join(out,name+'-'+String(Math.round(t*1000)).padStart(4,'0')+'.png'),bytes)
 }
 if(errors.length)throw Error(errors.join('\n'))
 await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
