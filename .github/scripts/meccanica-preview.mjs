import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import path from 'node:path';
const src='templates/_drafts/meccanica-robotics',out=process.argv[2];
assert(out&&path.isAbsolute(out),'absolute isolated output required');
const base=path.join(out,'cinema');await mkdir(path.join(base,'technology'),{recursive:true});await mkdir(path.join(out,'media-review'),{recursive:true});
const ledger=JSON.parse(await readFile(path.join(src,'sources.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const hdr=await readFile(path.join(src,'media-review/foundry.hdr'));assert.equal(sha(hdr),ledger.environment.sha256);await writeFile(path.join(out,'media-review/foundry.hdr'),hdr);
const fallback=await readFile(path.join(src,'media-review/MC-P01.jpg'));assert.equal(sha(fallback),ledger.photos[0].sha256);
// The genuine image is an independent, credited fallback, not an actual fictional facility.
await copyFile(path.join(src,'media-review/MC-P01.webp'),path.join(out,'media-review/MC-P01.webp'));
for(const page of ['index.html','technology/index.html']){
 let html=await readFile(path.join(src,'cinema',page),'utf8');
 html=html.replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace(/MC-P01\.jpg/g,'MC-P01.webp');
 assert(!html.includes('node_modules'));assert(html.includes('noindex,nofollow'));
 await writeFile(path.join(base,page),html);
}
await copyFile(path.join(src,'cinema/cinema.css'),path.join(base,'cinema.css'));
// Bundling keeps the existing module URL in cinema/, so relative HDR/route resolution is identical.
await build({entryPoints:[path.join(src,'cinema/boot.mjs')],outfile:path.join(base,'boot.mjs'),bundle:true,format:'esm',platform:'browser',target:['es2022','safari16'],minify:true,legalComments:'eof',logLevel:'info'});
await copyFile('node_modules/three/LICENSE',path.join(out,'THREE-LICENSE.txt'));
await writeFile(path.join(out,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=cinema/"><title>MECCANICA preview</title></head><body><a href="cinema/">Open the MECCANICA preview</a><script>location.replace("cinema/"+location.search+location.hash)</script></body></html>');
const manifest={revision:'fcb9b5b5f70cdf82236d7ceae79d09bc30fb8f68',sourceRun:47752071419,sourceArtifact:16030074666,reviewRun:47754402268,three:'0.180.0',esbuild:'0.25.0',status:'Unlisted two-route cinematic review. Original illustrative geometry. Not a real factory or finished template. Rights review pending.',assets:[]};
for(const f of ['index.html','cinema/index.html','cinema/technology/index.html','cinema/cinema.css','cinema/boot.mjs','THREE-LICENSE.txt','media-review/foundry.hdr','media-review/MC-P01.webp']){const b=await readFile(path.join(out,f));manifest.assets.push({path:f,bytes:b.length,sha256:sha(b)});}
manifest.photo={source:ledger.photos[0].source,author:ledger.photos[0].author,license:ledger.photos[0].license,originalSha256:ledger.photos[0].sha256,derivative:'EXIF orientation, proportional resize to max 1800px, WebP quality 83. No generated edits.'};
manifest.hdr=ledger.environment;await writeFile(path.join(out,'PREVIEW-PROVENANCE.json'),JSON.stringify(manifest,null,2)+'\n');
assert(manifest.assets.reduce((s,a)=>s+a.bytes,0)<3500000,'preview asset budget exceeded');
console.log('Self-contained preview assembled; pinned source, bundled runtime, exact HDR and credited local fallback.');
