import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {calculate,dollars} from './resources-data.mjs';
const dir='templates/_drafts/boomer-automation/',base='http://127.0.0.1:8080/'+dir,out='boomer-integrated-evidence';
mkdirSync(out,{recursive:true});
const pages=["editorial.html","services.html","website-design.html","digital-advertising.html","search-optimization.html","automation-systems.html","portfolio.html","process.html","about.html","resources.html","resources/advertising-planner.html","contact.html","privacy.html","contact-brief.html","industry-benchmarks.html","guides/website-strategy-pricing.html","guides/google-ads-strategy-pricing.html","guides/social-media-advertising-pricing.html"];
const local=new Map(pages.map(f=>[f,readFileSync(dir+f,'utf8')]));
const report={sourcePages:pages.length,internalAnchors:0,localReferences:0,views:[],axe:[],notes:['Automated checks are not a WCAG conformance claim. Visual and physical-device review remains separate.']};
const email='mailto:boomerautomationinc'+'@gmail.com';
for(const [file,html] of local){assert(!html.includes(email.slice(7)),file+' contains raw email address');const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,file+' duplicate ID');assert(/name="robots" content="noindex,nofollow"/.test(html),file+' noindex');for(const m of html.matchAll(/<(?:a|img|script|link|iframe)\b[^>]*?\b(?:href|src)="([^"]+)"/g)){const raw=m[1].replaceAll('&amp;','&');const u=new URL(raw,base+file);if(u.origin!==new URL(base).origin)continue;const f=decodeURIComponent(u.pathname.slice(1));assert(existsSync(f),file+' missing '+raw);report.localReferences++;if(u.hash&&local.has(f.slice(dir.length))){const target=local.get(f.slice(dir.length));assert(target.includes('id="'+decodeURIComponent(u.hash.slice(1))+'"'),file+' broken '+raw);report.internalAnchors++}}}
assert.equal(calculate({profit:null}).profit,null);assert.equal(calculate({profit:'   '}).profit,null);assert.equal(calculate({overrideLow:.1,overrideHigh:50}).override,false);assert.equal(calculate({profit:10000001}).profit,null);assert.equal(calculate({budget:0}).allInCAC,null);assert.equal(dollars(-100),'-$100');
const axe=readFileSync('node_modules/axe-core/axe.min.js','utf8');
const failures=[];
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const b=await engine.launch();
 try{
  const sizes=name==='chromium'?[[1920,1080],[1440,900],[1280,720],[1024,768],[768,1024],[390,844],[320,568],[844,390]]:[[1440,900],[390,844],[320,568],[844,390]];
  for(const [width,height] of sizes){
   const page=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
   let errors=[],prod=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:\/\/(?:www\.)?boomerautomation\.com(?:\/|$)/i.test(r.url()))prod.push(r.url())});
   for(const file of pages){
    errors=[];prod=[];
    try{
     const res=await page.goto(base+file,{waitUntil:'domcontentloaded'});assert(res?.ok(),'page failed to load');
     await page.locator('main h1').waitFor({state:'visible'});await page.evaluate(()=>document.fonts.ready);
     assert.equal(await page.locator('main').count(),1);assert.equal(await page.locator('h1').count(),1);
     assert.equal(await page.locator('link[href*="polish-b28.css"]').count(),1);
     const layout=await page.evaluate(()=>{
      const visible=e=>!e.closest('[hidden]')&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
      const invalid=[];
      for(const e of document.querySelectorAll('main h1,main h2,main h3,main .book strong,main .recommended-value')){
       if(!visible(e))continue;
       const r=e.getBoundingClientRect();if(r.left< -2||r.right>innerWidth+2||e.scrollWidth>e.clientWidth+3||e.scrollHeight>e.clientHeight+3)invalid.push(e.textContent.trim());
      }
      return {overflow:document.documentElement.scrollWidth-innerWidth,invalid}
     });
     assert(layout.overflow<=2,'horizontal overflow '+layout.overflow);
     assert.deepEqual(layout.invalid,[],'text outside its box');
     assert(!(await page.locator('body').innerText()).includes(email.slice(7)),'visible raw email');
     for(const a of await page.locator('a[href^="mailto:"]').all()){assert.equal(await a.getAttribute('href'),email);assert.equal((await a.innerText()).trim(),'Email us')}
     const skip=page.locator('a.skip,a.site-skip');assert.equal(await skip.count(),1);
     await skip.focus();await page.keyboard.press('Enter');assert(await page.evaluate(()=>document.activeElement===document.querySelector('main')),'skip focus');
     await page.evaluate(()=>scrollTo({top:Math.min(500,document.documentElement.scrollHeight-innerHeight),behavior:'instant'}));
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     assert.equal(await page.locator('header[data-site-header]').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(8, 11, 14)','header must be opaque');
     if(file==='editorial.html'||file==='services.html'){
      assert.equal(await page.locator('.offer-cards .offer-row').count(),4);
      assert.equal(await page.locator('.offer-cards .offer-link').count(),4);
     }
     if(file==='editorial.html'){
      assert.equal(await page.locator('.artwork:visible').count(),1);
      const links=await page.locator('.artwork').evaluateAll(es=>es.every(e=>e.querySelector('.art-image-link').href===e.querySelector('.art-caption a').href));
      assert(links,'frame images and captions must open the same sites');
     }
     if(file==='process.html'||file==='about.html'){
      const target=file==='process.html'?'#audit':'#software',nav=file==='process.html'?'.stage-navigation':'.documentary-nav';
      await page.locator(target).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      if(height>540)assert(await page.locator(target).evaluate((e,nav)=>e.getBoundingClientRect().top>=document.querySelector(nav).getBoundingClientRect().bottom-2,nav),'anchor under sticky navigation');
     }
     if(width===1440||width===390){
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      await page.screenshot({path:out+'/'+name+'-'+width+'-'+file.replaceAll('/','-')+'.png'});
      if(['editorial.html','services.html','website-design.html','portfolio.html','process.html','about.html','resources.html','resources/advertising-planner.html','contact.html'].includes(file)){
       await page.addScriptTag({content:axe});
       const result=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
       report.axe.push({engine:name,width,file,violations:result});
      }
     }
     assert.deepEqual(errors,[],'runtime errors');assert.deepEqual(prod,[],'production requests');
     report.views.push({engine:name,width,height,file,pass:true});
    }catch(e){const issue={engine:name,width,height,file,error:e.message};failures.push(issue);report.views.push({...issue,pass:false});console.error('FAIL',JSON.stringify(issue))}
   }
   await page.close();console.log('CHECKED',name,width,height,pages.length+' pages');
  }
 }finally{await b.close()}
}
writeFileSync(out+'/integrated-audit.json',JSON.stringify(report,null,2));
console.log('INTEGRATED AUDIT',JSON.stringify({views:report.views.length,passed:report.views.filter(x=>x.pass).length,failures:failures.length,axeFindings:report.axe.reduce((n,x)=>n+x.violations.length,0)}));
assert.equal(failures.length,0,'See integrated-audit.json for per-page failures; accessibility findings remain advisory.');
