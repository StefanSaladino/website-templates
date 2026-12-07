import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import path from 'node:path';
const src='templates/_drafts/meccanica-robotics',out=process.argv[2];
assert(out&&path.isAbsolute(out),'absolute isolated output required');
const checkpoint=JSON.parse(await readFile(path.join(src,'CHECKPOINT.json'),'utf8'));
const base=path.join(out,'cinema');
const ledger=JSON.parse(await readFile(path.join(src,'sources.json'),'utf8'));
const prior=JSON.parse(await readFile(path.join(out,'PREVIEW-PROVENANCE.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const assetNames=['media-review/foundry.hdr','media-review/MC-P01.webp'];
// Reuse the already-published, provenance-verified bytes instead of relying on expiring CI archives.
for(const f of assetNames){const b=await readFile(path.join(out,f)),a=prior.assets.find(a=>a.path===f);assert(a&&a.sha256===sha(b)&&a.bytes===b.length,'published media integrity '+f);}
assert.equal(sha(await readFile(path.join(out,assetNames[0]))),ledger.environment.sha256);
assert.equal(prior.photo.originalSha256,ledger.photos[0].sha256);
assert.equal(prior.photo.source,ledger.photos[0].source);
const routes=['index.html','technology/index.html','services/index.html','projects/index.html','contact/index.html'];
const entry=['boot.mjs','menu.mjs','brief.mjs'];
for(const page of routes){
 await mkdir(path.dirname(path.join(base,page)),{recursive:true});
 let html=await readFile(path.join(src,'cinema',page),'utf8');
 html=html.replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace(/MC-P01\.jpg/g,'MC-P01.webp');
 assert(!html.includes('node_modules'));assert(html.includes('noindex,nofollow'));
 await writeFile(path.join(base,page),html);
}
await copyFile(path.join(src,'cinema/cinema.css'),path.join(base,'cinema.css'));
for(const f of entry)await build({entryPoints:[path.join(src,'cinema',f)],outfile:path.join(base,f),bundle:true,format:'esm',platform:'browser',target:['es2022','safari16'],minify:true,legalComments:'eof',logLevel:'info'});
await copyFile('node_modules/three/LICENSE',path.join(out,'THREE-LICENSE.txt'));
const manifest={revision:checkpoint.revision,checkpoint:checkpoint.id,buildRevision:process.env.GITHUB_SHA||null,sourceRun:prior.sourceRun,sourceArtifact:prior.sourceArtifact,three:'0.180.0',esbuild:'0.25.0',status:'Unlisted development checkpoint. Original illustrative geometry, not a real factory or finished template. Rights review pending.',assets:[],photo:prior.photo,hdr:ledger.environment};
for(const f of ['index.html',...routes.map(f=>'cinema/'+f),'cinema/cinema.css',...entry.map(f=>'cinema/'+f),'THREE-LICENSE.txt',...assetNames]){const b=await readFile(path.join(out,f));manifest.assets.push({path:f,bytes:b.length,sha256:sha(b)});}
const total=manifest.assets.reduce((s,a)=>s+a.bytes,0);if(total>=4000000)console.warn('Nonblocking preview asset budget review:',total,'bytes');
await writeFile(path.join(out,'PREVIEW-PROVENANCE.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Packaged checkpoint',checkpoint.id,checkpoint.revision,'with',routes.length,'routes and local media/runtime.');
