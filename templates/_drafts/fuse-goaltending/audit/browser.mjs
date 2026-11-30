import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900},{width:844,height:390}]){
  const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/templates/_drafts/fuse-goaltending/');
  await page.locator('#app').waitFor({state:'visible'});
  assert(await page.locator('#zone').isDisabled());
  assert.equal(await page.locator('.construction-scene').count(),5);
  // Synthetic 2x2 pixel fixtures are tests only; never served as product photographs.
  const png=async(mask=false)=>Buffer.from(await page.evaluate(mask=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle=mask?'#000':'#ddd';x.fillRect(0,0,2,2);if(mask){x.fillStyle='#fff';x.fillRect(0,0,1,2)}return c.toDataURL('image/png').split(',')[1]},mask),'base64');
  await page.locator('#setup summary').click();
  await page.locator('#photo-file').setInputFiles({name:'test-fixture.png',mimeType:'image/png',buffer:await png()});
  await page.locator('#custom-photo').waitFor({state:'visible'});
  assert(await page.locator('#apply').isDisabled());
  await page.locator('#mask-file').setInputFiles({name:'test-mask.png',mimeType:'image/png',buffer:await png(true)});
  await page.waitForFunction(()=>!document.querySelector('#apply').disabled);
  await page.locator('#swatches button[aria-label="red"]').click();
  const read=()=>page.evaluate(()=>['hero-photo','custom-photo'].map(id=>Array.from(document.getElementById(id).getContext('2d').getImageData(0,0,2,2).data)));
  let pixels=await read();assert.deepEqual(pixels[0],pixels[1]);assert(pixels[0][0]>pixels[0][1]);assert.deepEqual(pixels[0].slice(4,8),[221,221,221,255]);
  await page.locator('#zone').selectOption('zone-2');assert(await page.locator('#apply').isDisabled());
  await page.locator('#reset-all').click();pixels=await read();assert.deepEqual(pixels[0].slice(0,8),[221,221,221,255,221,221,221,255]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('3 viewport browser checks passed');
}finally{await browser.close()}
