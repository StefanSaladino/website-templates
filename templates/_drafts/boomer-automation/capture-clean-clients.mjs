import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir='boomer-client-capture-review';mkdirSync(dir,{recursive:true});
const browser=await chromium.launch();const report=[];
const hash=b=>createHash('sha256').update(b).digest('hex');
const names=/^(reject( all| non-essential| non essential| optional)?|decline( all| optional| non-essential| non essential)?|deny( all)?|only necessary|necessary only|essential only|use necessary cookies only|accept necessary only|continue without accepting|reject optional cookies|reject non-essential cookies|decline optional cookies|do not consent|refuse all)$/i;
const acceptNames=/^(accept( all)?|allow all|accept all cookies|agree|i agree|accept cookies|got it|ok|okay)$/i;
try{for(const [slug,url] of [['longonot','https://longonotgroup.com/'],['david','https://davidcolavita.com/']]){
 const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});const page=await context.newPage();let action=null;
 try{
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});assert(response?.ok(),'non-success response');
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1800);
  await page.screenshot({path:dir+'/'+slug+'-before.png',animations:'disabled'});
  const initial=await page.evaluate(()=>document.body.innerText.slice(0,14000));
  for(const rx of [names,acceptNames]){if(action)break;for(const frame of page.frames()){const candidates=frame.getByRole('button',{name:rx});for(let i=0;i<await candidates.count();i++){const c=candidates.nth(i);if(!await c.isVisible())continue;const description=await c.evaluate(e=>{const container=e.closest('[role=dialog],[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[id*=privacy i],[class*=privacy i]');return{text:(e.innerText||e.getAttribute('aria-label')||'').trim(),context:container?.innerText?.slice(0,3000)||''}});if(!/cookie|consent|privacy|tracking/i.test(description.context)&&!/cookie|consent|privacy/i.test(initial))continue;await c.click({timeout:2500});action={button:description.text,frame:frame.url(),kind:rx===names?'reject optional / necessary only':'accept in temporary capture browser'};break}if(action)break}}
  await page.waitForTimeout(1200);
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}).map(i=>i.decode()))});
  const after=await page.evaluate(()=>({title:document.title,visibleConsent:[...document.querySelectorAll('button,[role=button],a')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&s.visibility!=='hidden'&&s.display!=='none'&&/^(accept all|reject all|accept cookies|reject cookies|cookie settings|manage cookies)$/i.test((e.innerText||e.getAttribute('aria-label')||'').trim())}).map(e=>e.innerText||e.getAttribute('aria-label'))}));
  const bytes=await page.screenshot({path:dir+'/'+slug+'-candidate.png',animations:'disabled'});report.push({slug,url,finalUrl:page.url(),status:response.status(),viewport:[1440,900],action,after,sha256:hash(bytes),capturedAt:new Date().toISOString(),disposition:'Candidate only; inspect actual screenshot before promoting. No page CSS manipulation.'});
 }catch(e){report.push({slug,url,error:String(e),disposition:'retain existing capture'});await page.screenshot({path:dir+'/'+slug+'-error.png'}).catch(()=>{})}finally{await context.close()}
}}finally{await browser.close();writeFileSync(dir+'/capture-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
