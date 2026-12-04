import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
const out='boomer-brand-evidence';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch();
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:'reduce'});
 const page=await context.newPage();
 await page.goto('https://boomerautomation.com/',{waitUntil:'domcontentloaded',timeout:45000});
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:out+'/production-desktop.png',animations:'disabled',fullPage:true,timeout:30000});
 const data=await page.evaluate(()=>{
  const abs=x=>new URL(x,location.href).href;
  const style=el=>{const s=getComputedStyle(el);return {color:s.color,backgroundColor:s.backgroundColor,borderColor:s.borderColor,fontFamily:s.fontFamily,fontWeight:s.fontWeight,fontSize:s.fontSize};};
  const sample=['html','body','header','nav','main','h1','h2','a','button','footer'].map(s=>{const e=document.querySelector(s);return {selector:s,style:e?style(e):null};});
  const root=getComputedStyle(document.documentElement);
  const cssVariables=Array.from(root).filter(n=>n.startsWith('--')).map(n=>[n,root.getPropertyValue(n).trim()]);
  return {url:location.href,title:document.title,icons:[...document.querySelectorAll('link[rel*="icon"]')].map(e=>({url:e.href,rel:e.rel,sizes:e.sizes.value,type:e.type})),stylesheets:[...document.querySelectorAll('link[rel="stylesheet"]')].map(e=>e.href),brandImages:[...document.querySelectorAll('header img,nav img,footer img,img[alt*="logo" i],img[alt*="Boomer" i]')].map(e=>({url:e.currentSrc||e.src,alt:e.alt,width:e.naturalWidth,height:e.naturalHeight})),inlineBrandSvg:[...document.querySelectorAll('header svg,nav svg')].map(e=>e.outerHTML.slice(0,20000)),sample,cssVariables};
 });
 writeFileSync(out+'/brand-reference.json',JSON.stringify(data,null,2));
 const origin=new URL(data.url).origin;
 const links=[...data.icons,...data.brandImages,...data.stylesheets.map(url=>({url,rel:'stylesheet'}))];
 if(!data.icons.length)links.unshift({url:new URL('/favicon.ico',origin).href,rel:'fallback-icon'});
 for(const [i,asset] of links.entries()){
  if(!asset.url||!asset.url.startsWith(origin+'/'))continue;
  try{
   const res=await context.request.get(asset.url,{timeout:15000});const ct=res.headers()['content-type']||'';
   if(!res.ok()||ct.includes('text/html')){console.log('SKIP',asset.url,res.status(),ct);continue;}
   const body=await res.body();if(body.length>10*1024*1024)continue;
   const ext=new URL(asset.url).pathname.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'bin';
   const file='asset-'+String(i).padStart(2,'0')+'.'+ext;
   writeFileSync(out+'/'+file,body);
   console.log('CAPTURE',file,asset.url,ct,body.length);
   if((asset.rel||'').includes('icon')&&ct.includes('image')){
    const icon=await context.newPage();await icon.goto(asset.url,{waitUntil:'domcontentloaded',timeout:15000});await icon.screenshot({path:out+'/icon-'+i+'.png'});await icon.close();
   }
  }catch(e){console.log('ASSET ERROR',asset.url,e.message);}
 }
 await page.setViewportSize({width:390,height:844});
 await page.reload({waitUntil:'domcontentloaded',timeout:45000});
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:out+'/production-mobile.png',animations:'disabled',fullPage:true,timeout:30000});
 console.log('BRAND REFERENCE',JSON.stringify({icons:data.icons,brandImages:data.brandImages,cssVariables:data.cssVariables,sample:data.sample}));
}finally{await browser.close();}
