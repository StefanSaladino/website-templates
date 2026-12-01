import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
const url='http://127.0.0.1:8080/templates/_drafts/oltre-dolomiti/';
const dir='templates/_drafts/oltre-dolomiti/audit/o13-evidence';
mkdirSync(dir,{recursive:true});
const report=[];
const sizes=[[1440,900],[390,844],[320,568],[844,390],[768,1024]];
async function checkLayout(p,label){
 const issues=await p.evaluate(()=>{
  const out=[], w=innerWidth;
  if(document.documentElement.scrollWidth>w+1)out.push('horizontal page overflow');
  for(const e of document.querySelectorAll('.site-header a,.site-header button,.scene h1,.scene h2,.scene .description,.scene .eyebrow')){
   if(!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;
   const r=e.getBoundingClientRect();
   const range=document.createRange();range.selectNodeContents(e);
   const t=range.getBoundingClientRect();
   if(r.left < -1||r.right>w+1||t.left < -1||t.right>w+1)out.push('horizontal clipping: '+e.textContent);
   const s=e.closest('.scene');
   if(s){const b=s.getBoundingClientRect();if(t.top<b.top-1||t.bottom>b.bottom+1)out.push('vertical clipping: '+e.textContent);}
  }
  const controls=[...document.querySelectorAll('.site-header button:not([hidden])')].filter(e=>e.getClientRects().length).map(e=>({text:e.textContent,box:e.getBoundingClientRect().toJSON()}));
  for(const c of controls)if(c.box.width<24||c.box.height<24)out.push('small target: '+c.text);
  for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){const a=controls[i].box,b=controls[j].box;if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)out.push('overlapping controls');}
  return out;
 });
 report.push({label,issues});assert.deepEqual(issues,[],label);
}
async function inspect(p,label){
 for(const [i,id] of ['apertura','ascesa','vetta','silenzio','oltre'].entries()){
  await p.locator('#'+id).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'start'}));
  await p.screenshot({path:dir+'/'+label+'-chapter-'+i+'.png'});
  await checkLayout(p,label+' chapter '+i);
 }
}
async function run(browser,label,full){
 for(const [width,height] of full?sizes:[[390,844],[320,568],[844,390]]){
  const name=label+'-'+width+'x'+height;
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[],media=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/\.(mp4|webm|mp3)(\?|$)/.test(r.url()))media.push(r.url());});
  await p.goto(url);await p.locator('#language-nav').waitFor({state:'visible'});
  assert.equal(await p.locator('html').getAttribute('lang'),'it');
  assert.equal(await p.locator('#language-nav').getAttribute('aria-label'),'Lingua');
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.className),'skip');
  await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'main');
  await p.getByRole('button',{name:'English'}).focus();await p.keyboard.press('Enter');
  assert.equal(await p.locator('html').getAttribute('lang'),'en');
  assert.equal(await p.locator('#language-nav').getAttribute('aria-label'),'Language');
  assert.equal(await p.getByRole('button',{name:'English'}).getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#motion').isVisible(),false);assert.equal(await p.locator('#sound').isVisible(),false);
  await inspect(p,name+'-en-reduced');
  await p.reload();assert.equal(await p.locator('html').getAttribute('lang'),'en');
  await p.getByRole('button',{name:'Italiano'}).click();await inspect(p,name+'-it-reduced');
  assert.deepEqual(media,[]);assert.deepEqual(errors,[]);await p.close();
  const q=await browser.newPage({viewport:{width,height},javaScriptEnabled:false});
  await q.goto(url);assert.equal(await q.locator('#language-nav').isVisible(),false);assert.equal(await q.locator('#motion').isVisible(),false);assert.equal(await q.locator('#sound').isVisible(),false);
  assert.equal(await q.locator('.scene').count(),5);assert.equal(await q.locator('.still').first().isVisible(),true);
  await q.screenshot({path:dir+'/'+name+'-nojs.png'});await q.close();
  const m=await browser.newPage({viewport:{width,height}});
  await m.goto(url);await m.locator('#motion').waitFor({state:'visible'});
  await m.locator('#motion').click();
  await checkLayout(m,name+'-it-motion-paused');
  await m.getByRole('button',{name:'English'}).click();
  await checkLayout(m,name+'-en-motion-paused');
  await m.screenshot({path:dir+'/'+name+'-motion-header.png'});await m.close();
  console.log('O13 ACCESSIBILITY/COMPOSITION PASS',name);
 }
}
try{for(const [engine,label,full] of [[chromium,'chromium',true],[webkit,'webkit',false]]){const b=await engine.launch({headless:true});try{await run(b,label,full);}finally{await b.close();}}}finally{writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));}
