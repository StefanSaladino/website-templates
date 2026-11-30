// Run locally, never in public CI. No copying of photographs into tracked paths.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const refs=JSON.parse(await readFile(new URL('../assets/photo-references.json',import.meta.url)));
const dest=new URL('../assets/local/',import.meta.url);
await mkdir(dest,{recursive:true});
const records=[];
for(const p of refs.photos){
 const response=await fetch(p.url,{signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error(p.name+': '+response.status);
 const data=Buffer.from(await response.arrayBuffer());
 const type=response.headers.get('content-type')||'';
 if(!type.startsWith('image/')||data.length<1000||!data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Expected PNG: '+p.name);
 await writeFile(new URL(p.name+'.png',dest),data);
 records.push({...p,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
}
await writeFile(new URL('local-provenance.json',dest),JSON.stringify(records,null,2));
console.log('Local references acquired:',records.length);
