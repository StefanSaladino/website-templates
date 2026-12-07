// Run from any working directory with Node 20+ and network access.
// Candidate download only; no file is written until each response is verified as JPEG.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
const root=dirname(fileURLToPath(import.meta.url));
const ledger=JSON.parse(await readFile(join(root,'sources.json'),'utf8'));
const out=join(root,'media-review');
await mkdir(out,{recursive:true});
function jpegDimensions(bytes){
 if(bytes[0]!==255||bytes[1]!==216)throw Error('Not a JPEG');
 let p=2;
 while(p+3<bytes.length){
   if(bytes[p++]!==255)throw Error('Invalid JPEG marker');
   while(bytes[p]===255)p++;
   const m=bytes[p++];
   if(m===0xd9||m===0xda)break;
   if(m===1||(m>=0xd0&&m<=0xd7))continue;
   if(p+2>bytes.length)break;
   const len=bytes.readUInt16BE(p);
   if(len<2||p+len>bytes.length)throw Error('Invalid JPEG segment');
   if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(m)){
     if(len<7)throw Error('Invalid JPEG SOF');
     return {width:bytes.readUInt16BE(p+5),height:bytes.readUInt16BE(p+3)};
   }
   p+=len;
 }
 throw Error('JPEG dimensions missing');
}
const report=[];
for(const s of ledger.photos){
 try{
   const res=await fetch(s.candidateOriginal,{signal:AbortSignal.timeout(30000),redirect:'follow'});
   if(!res.ok)throw Error('HTTP '+res.status);
   if(new URL(res.url).hostname!=='images.pexels.com')throw Error('Unexpected source host');
   const bytes=Buffer.from(await res.arrayBuffer());
   const size=jpegDimensions(bytes);
   const hash=createHash('sha256').update(bytes).digest('hex');
   if(size.width!==s.width||size.height!==s.height)throw Error('Dimension mismatch '+JSON.stringify(size));
   const file=s.id+'.jpg';
   await writeFile(join(out,file),bytes);
   report.push({id:s.id,file,source:res.url,sha256:hash,bytes:bytes.length,...size,status:'downloaded; visual and rights review pending'});
 }catch(e){report.push({id:s.id,status:'failed',error:String(e)});}
}
await writeFile(join(out,'acquisition-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(report.some(x=>x.status==='failed'))process.exitCode=1;
