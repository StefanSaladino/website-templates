import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const out='boomer-hero-studies';mkdirSync(out,{recursive:true});
const root='http://127.0.0.1:8080/templates/_drafts/boomer-automation/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]) {
const browser=await engine.launch();
try{for(const id of ['a','b'])for(const [width,height] of [[1440,900],[390,844],[320,568]]){
const page=await browser.newPage({viewport:{width,height},...(width<=700?{isMobile:true,hasTouch:true}:{}),reducedMotion:'reduce'});
const errs=[];page.on('pageerror',e=>errs.push(e.message));await page.goto(root+'hero-'+id+'.html');await page.locator('.hero h1').waitFor();await page.evaluate(()=>document.fonts.ready);await page.locator('.brand img').evaluate(i=>i.decode());await page.screenshot({path:out+'/'+id+'-'+name+'-'+width+'.png'});
const metrics=await page.evaluate(()=>{const hero=document.querySelector('.hero'),heading=hero.querySelector('h1'),cta=hero.querySelector('.cta');const rect=cta.getBoundingClientRect(),h=heading.getBoundingClientRect();return{overflow:document.documentElement.scrollWidth-innerWidth,ctaBottom:rect.bottom,ctaTop:rect.top,headingWidth:heading.scrollWidth,headingBox:h.width,headingBottom:h.bottom,heroHeight:hero.offsetHeight,viewport:innerHeight}});assert(metrics.overflow<=1,'page overflow');assert(metrics.headingWidth<=metrics.headingBox+2,'headline overflow');assert(metrics.ctaBottom<=metrics.viewport+1&&metrics.ctaTop>=0,'CTA above fold');assert(metrics.headingBottom<=metrics.ctaTop,'heading overlaps CTA');assert.deepEqual(errs,[]);console.log('PASS',id,name,width,height,JSON.stringify(metrics));await page.close();
}}finally{await browser.close()}
}
