/* Exercise real scroll progress, not merely the presence of animation classes. */
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BOOMER_PREVIEW_URL||'http://127.0.0.1:8080/templates/_drafts/boomer-automation/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch();
 try{
  for(const viewport of [{width:1440,height:900},{width:1280,height:720},{width:390,height:844}]){
   const page=await browser.newPage({viewport,reducedMotion:'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>sessionStorage.setItem('boomer-cinema-b12r4','1'));
   await page.goto(base+'editorial.html');
   await page.waitForFunction(()=>document.documentElement.classList.contains('cinema-active'));
   async function phase(q){
    await page.evaluate(q=>{
     const cinema=document.querySelector('.cinema'),stage=document.querySelector('.cinema-stage'),css=getComputedStyle(cinema);
     const [a,b,c]=['--intro-run','--project-run','--bridge-run'].map(k=>parseFloat(css.getPropertyValue(k)));
     const unit=(cinema.offsetHeight-stage.offsetHeight)/(a+4*b+c);
     const offset=q<=1?q*a:q<=5?a+(q-1)*b:a+4*b+(q-5)*c;
     scrollTo({top:scrollY+cinema.getBoundingClientRect().top+unit*offset,behavior:'instant'});
    },q);
    await page.waitForFunction(q=>Math.abs(Number(document.querySelector('.cinema').dataset.phase)-q)<.02,q);
   }
   await phase(.50);
   assert.equal(await page.locator('.fragments').getAttribute('data-render-ready'),'true');
   assert.equal(await page.locator('.fragments').getAttribute('data-assembled'),'false');
   await phase(1);
   assert.equal(await page.locator('.fragments').getAttribute('data-assembled'),'true');
   assert(await page.locator('.gallery-head').evaluate(e=>e.getBoundingClientRect().top>=document.querySelector('[data-site-header]').getBoundingClientRect().bottom-2),'gallery heading is covered');
   assert(await page.locator('.project-progress').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+2),'gallery controls are clipped');
   await phase(1.76);
   const clip=await page.locator('[data-art="1"]').evaluate(a=>parseFloat(a.style.getPropertyValue('--image-clip')));
   assert(clip>0&&clip<100,'incoming project is not shuttering');
   await phase(2);
   assert.equal(await page.locator('[data-project="1"]').getAttribute('aria-pressed'),'true');
   assert(await page.locator('[data-art="1"] .art-image-link').evaluate(a=>a.href===a.closest('article').querySelector('.art-caption a').href));
   await phase(5.85);
   assert.equal(await page.locator('.fragments').getAttribute('data-bridge-assembled'),'true');
   await phase(1);
   assert.equal(await page.locator('.fragments').getAttribute('data-assembled'),'true');
   await page.goto(base+'portfolio.html');
   await page.waitForFunction(()=>document.documentElement.classList.contains('gallery-motion'));
   const exhibit=page.locator('#exhibit-longonot');
   async function approach(q){
    await exhibit.evaluate((e,q)=>{
     const stage=e.querySelector('.exhibit-stage'),sticky=parseFloat(getComputedStyle(stage).top),span=e.offsetHeight-stage.offsetHeight;
     scrollTo({top:scrollY+e.getBoundingClientRect().top-sticky+span*q,behavior:'instant'});
    },q);
    await page.waitForFunction(q=>Math.abs(Number(document.querySelector('#exhibit-longonot').style.getPropertyValue('--approach'))-q)<.025,q);
   }
   await approach(.14);
   assert(await exhibit.evaluate(e=>Math.abs(parseFloat(e.style.getPropertyValue('--angle')))>8),'perspective approach is static');
   await approach(1);
   assert(await exhibit.evaluate(e=>Math.abs(parseFloat(e.style.getPropertyValue('--angle')))<1),'frame should be square at rest');
   assert(await exhibit.evaluate(e=>{
     const label=e.querySelector('.exhibit-ident').getBoundingClientRect(),frame=e.querySelector('.exhibit-frame').getBoundingClientRect(),plaque=e.querySelector('.exhibit-plaque').getBoundingClientRect(),directory=document.querySelector('.hall-directory').getBoundingClientRect();
     return label.top>=directory.bottom-2&&frame.top>=label.bottom-2&&frame.bottom<=plaque.top+2&&plaque.bottom<=innerHeight+2&&frame.height>80;
   }),'exhibition stage is clipped or overlapping');
   await exhibit.locator('.enter-link').click();
   await page.locator('.frame-transfer').waitFor({state:'visible'});
   await page.locator('.frame-transfer').waitFor({state:'detached'});
   await page.locator('#inside-longonot').waitFor({state:'visible'});
   assert.equal(await page.locator('#inside-longonot').evaluate(e=>e.classList.contains('is-transferring')),false);
   await page.keyboard.press('Escape');
   assert(await exhibit.locator('.enter-link').evaluate(e=>document.activeElement===e));
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('PASS',name,viewport,'signature, shutter, reverse, rail, portfolio, frame transfer');
  }
 }finally{await browser.close()}
}
