import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const base = process.env.BOOMER_PREVIEW_URL || 'http://127.0.0.1:8080/templates/_drafts/boomer-automation/';
const pages = ['editorial','services','website-design','digital-advertising','search-optimization','automation-systems','portfolio','process','about','resources','resources/advertising-planner','guides/website-strategy-pricing','guides/google-ads-strategy-pricing','guides/social-media-advertising-pricing','industry-benchmarks','contact','contact-brief','privacy'];
const out = 'boomer-b26-evidence';
mkdirSync(out, {recursive: true});
for (const [name, engine] of [['chromium',chromium],['webkit',webkit]]) {
  const browser = await engine.launch();
  try {
    for (const [width,height] of name === 'chromium' ? [[1440,900],[1280,720],[768,1024],[390,844],[320,568]] : [[390,844],[1440,900]]) {
      const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
      for (const slug of pages) {
        const errors=[];
        const onError = e=>errors.push(e.message);
        page.on('pageerror',onError);
        const response = await page.goto(base+slug+'.html');
        assert(response?.ok(), slug+' failed to load');
        await page.locator('main h1').waitFor({state:'visible'});
        assert.equal(await page.locator('link[href*="polish-b26.css"]').count(),1,slug+' missing B26 stylesheet');
        const layout = await page.evaluate(()=>{
          const visible = e => !e.closest('[hidden]') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
          const invalid = [];
          for(const heading of document.querySelectorAll('main h1, main h2, main h3')) {
            if (!visible(heading)) continue;
            const rect=heading.getBoundingClientRect();
            if(rect.left < -2 || rect.right > innerWidth + 2 || heading.scrollWidth > heading.clientWidth+3 || heading.scrollHeight > heading.clientHeight+3) invalid.push(heading.textContent.trim());
          }
          return {viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,invalid};
        });
        assert(layout.scrollWidth<=width+2,slug+' horizontal overflow: '+JSON.stringify(layout));
        assert.deepEqual(layout.invalid,[],slug+' clipped heading(s)');
        if(slug==='editorial') {
          assert.equal(await page.locator('.artwork:visible').count(),1);
          assert(await page.locator('#services').evaluate(el=>el.getBoundingClientRect().top+scrollY<innerHeight*3.2),'services are too far down the homepage');
          for(let i=0;i<5;i++) {
            const button=page.locator('[data-project="'+i+'"]');
            await button.click();
            await page.waitForFunction(i=>document.querySelector('[data-project="'+i+'"]').getAttribute('aria-pressed')==='true',i);
            assert.equal(await button.getAttribute('aria-pressed'),'true');
            const artwork=page.locator('.artwork[data-art="'+i+'"]');
            assert(await artwork.isVisible());
            assert.equal(await artwork.locator('.art-image-link').getAttribute('href'),await artwork.locator('.art-caption a').getAttribute('href'));
          }
          await page.locator('[data-project="0"]').focus();
          await page.keyboard.press('ArrowRight');
          await page.waitForFunction(()=>document.querySelector('[data-project="1"]').getAttribute('aria-pressed')==='true');
          assert.equal(await page.locator('[data-project="1"]').getAttribute('aria-pressed'),'true');
        }
        if(slug==='services') assert.equal(await page.locator('.offer-cards .offer-row').count(),4);
        if(slug==='process') assert.equal(await page.locator('.process-stage:visible').count(),6);
        if(slug==='portfolio') {
          assert.equal(await page.locator('.exhibit-stage:visible').count(),7);
          const overlap=await page.locator('.exhibit-stage').evaluateAll(stages=>stages.some(s=>{
            const label=s.querySelector('.exhibit-ident').getBoundingClientRect();
            const frame=s.querySelector('.exhibit-frame').getBoundingClientRect();
            const plaque=s.querySelector('.exhibit-plaque').getBoundingClientRect();
            return frame.top<label.bottom-2||frame.bottom>plaque.top+2||frame.height<40;
          }));
          assert.equal(overlap,false,'exhibit image intersects its heading or plaque');
        }
        assert.deepEqual(errors,[],slug+' runtime errors');
        page.off('pageerror',onError);
        if(width===1440||width===390) {
          await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
          await page.screenshot({path:out+'/'+name+'-'+width+'-'+slug.replaceAll('/','-')+'.png'});
        }
      }
      await page.close();
      console.log('PASS',name,width,height,pages.length+' pages');
    }
    const page=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
    await page.goto(base+'editorial.html');
    assert.equal(await page.locator('.artwork:visible').count(),5,'all five projects must remain accessible without JS');
    await page.close();
  } finally { await browser.close(); }
}
