// Browser-only asset intake; never POST, upload or persist images on a server.
const required=['manifest.json','front-pair.png','front-and-side.png','side-profile.png','rear-pair.png','knee-block.png','strap-detail.png',...Array.from({length:6},(_,i)=>'masks/zone-'+(i+1)+'.png')];
const allowed=new Set([...required,'pad-left.png','pad-right.png']);
let entries=new Map(),urls=new Map();
export async function unpack(file){
 if(file.size>25000000)throw Error('Photo pack exceeds 25 MB.');
 const buf=await file.arrayBuffer(),v=new DataView(buf),next=new Map();let p=0;
 while(p+30<=v.byteLength&&v.getUint32(p,true)===0x04034b50){
  const flags=v.getUint16(p+6,true),method=v.getUint16(p+8,true),size=v.getUint32(p+18,true),plain=v.getUint32(p+22,true),nl=v.getUint16(p+26,true),xl=v.getUint16(p+28,true),start=p+30+nl+xl;
  if(flags&9||start+size>buf.byteLength||plain>12000000)throw Error('Unsupported archive. Choose the VANTA browser asset ZIP.');
  const name=new TextDecoder().decode(new Uint8Array(buf,p+30,nl)).replace(/^assets\/local\//,'');
  if(allowed.has(name)){
   let data=new Blob([buf.slice(start,start+size)]);
   if(method===8&&typeof DecompressionStream!=='undefined')data=await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
   else if(method!==0)throw Error('Use the uncompressed VANTA browser asset ZIP.');
   if(data.size!==plain||next.has(name))throw Error('Invalid photo pack.');
   next.set(name,new Blob([data],{type:name.endsWith('.json')?'application/json':'image/png'}));
  }
  p=start+size;
 }
 if(required.some(n=>!next.has(n)))throw Error('Photo pack is incomplete. Select the VANTA browser asset ZIP.');
 const m=JSON.parse(await next.get('manifest.json').text());if(m.publish!==false||m.branding?.brand!=='NORTHLINE'||m.branding?.model!=='VANTA')throw Error('Choose the rebranded VANTA asset pack.');
 for(const u of urls.values())URL.revokeObjectURL(u);urls.clear();entries=next;
}
export function asset(name){const b=entries.get(name);if(!b)throw Error('Missing photo '+name);return Promise.resolve(new Response(b))}
export function assetURL(name){if(!urls.has(name)){const b=entries.get(name);if(!b)throw Error('Missing photo '+name);urls.set(name,URL.createObjectURL(b))}return urls.get(name)}
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('northline-vanta-preview-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export async function cached(){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('files','readonly'),r=t.objectStore('files').get('pack');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);t.oncomplete=()=>d.close()})}
export async function cache(file){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('files','readwrite');t.objectStore('files').put(file,'pack');t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>{d.close();reject(t.error)}})}
