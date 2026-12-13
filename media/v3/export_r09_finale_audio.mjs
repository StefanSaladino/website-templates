// Export the exact pinned source score and map it to R08's verified frame edit.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const [site,evidence,out]=process.argv.slice(2);
const {renderScore,score,markers,verifySound}=await import(pathToFileURL(resolve(site,'finale/rig/audio-score.mjs')).href);
const e=JSON.parse(readFileSync(evidence,'utf8')),fps=30,rate=score.sampleRate,spf=rate/fps;
if(e.source_revision!==process.env.ROT67_REVISION||e.source_frames!==414||spf!==800)throw Error('Provenance/clock mismatch');
const src=renderScore(),qa=verifySound(),pcm=new Float32Array(e.frames*spf);
let cursor=0,sourceCursor=0;const segments=[],mapped=[];
for(const seg of e.timeline){
 if(seg.output_start!==cursor)throw Error('Output gap');
 if(seg.type==='play'){
  if(seg.source_start!==sourceCursor)throw Error('Source gap');
  const begin=seg.source_start*spf,end=(seg.source_end+1)*spf,offset=cursor*spf;
  for(let i=begin;i<end;i++)pcm[offset+i-begin]=src[i]||0;
  for(const m of markers)if(m.t>=begin/rate&&m.t<end/rate)mapped.push({...m,output:cursor/fps+m.t-begin/rate});
  // Fade only at actual discontinuities. 8 ms; no change to the source event clock.
  const fade=Math.round(.008*rate);
  if(cursor>0)for(let j=0;j<fade;j++)pcm[offset+j]*=j/fade;
  if(seg.source_end<e.source_frames-1)for(let j=0;j<fade;j++)pcm[offset+(end-begin)-1-j]*=j/fade;
  sourceCursor=seg.source_end+1;
 }else if(seg.type==='hold'){
  if(seg.source_frame!==sourceCursor-1)throw Error('Hold is not on preceding source frame');
 }else throw Error('Unknown segment');
 segments.push({...seg,samples:seg.frames*spf});
 cursor+=seg.frames;
}
if(cursor!==e.frames||sourceCursor!==e.source_frames||mapped.length!==markers.length)throw Error('Incomplete map');
let peak=0;for(const v of pcm){if(!Number.isFinite(v))throw Error('Nonfinite output');peak=Math.max(peak,Math.abs(v))}
const silence=segments.filter(x=>x.type==='hold').every(s=>pcm.subarray(s.output_start*spf,(s.output_start+s.frames)*spf).every(x=>x===0));
if(!silence||peak>.761||peak<.1)throw Error('Hold or peak gate');
function wav(p){let b=Buffer.alloc(44+p.length*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(p.length*2,40);for(let i=0;i<p.length;i++)b.writeInt16LE(Math.round(p[i]*32767),44+i*2);return b}
mkdirSync(out,{recursive:true});writeFileSync(resolve(out,'finale-source-score.wav'),wav(src));writeFileSync(resolve(out,'finale-editorial-score.wav'),wav(pcm));
writeFileSync(resolve(out,'r09-finale-audio-qa.json'),JSON.stringify({source_revision:e.source_revision,source_score:'finale/rig/audio-score.mjs',video_sha256:e.sha256,sample_rate:rate,source_samples:src.length,output_samples:pcm.length,output_seconds:pcm.length/rate,peak,hold_silence:silence,markers:mapped,source_qa:qa,segments,status:'standalone source-score proof; not assembled or publicly cleared'},null,2));
