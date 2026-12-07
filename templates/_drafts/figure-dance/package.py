import json, hashlib, sys, pathlib, shutil
src=pathlib.Path('templates/_drafts/figure-dance/'); archive=pathlib.Path(sys.argv[1]); dest=pathlib.Path(sys.argv[2]); prior=json.loads((dest/'ASSET-PROVENANCE.json').read_text()); records=prior['photos']; expected={'lift':10273400,'duet':10273381,'bend':10273377,'rise':10273408,'hold':10273402,'overhead':10273336}
for r in records:
 b=(dest/r['localFile']).read_bytes(); assert hashlib.sha256(b).hexdigest()==r['derivativeSha256']
ledger=json.loads((archive/'acquisition.json').read_text())
for name,ident in expected.items():
 if any(r['role']==name and r['id']==ident for r in records): continue
 r=next(x for x in ledger if x['id']==ident); b=(archive/'photos'/(str(ident)+'.webp')).read_bytes(); assert hashlib.sha256(b).hexdigest()==r['derivativeSha256']; local='assets/'+name+'.webp'; (dest/local).write_bytes(b); records.append(dict(r,localFile=local,role=name))
assert {r['role']:r['id'] for r in records}==expected
for f in ['index.html','style.css','motion.mjs','work/index.html']:
 (dest/f).parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(src/f,dest/f)
(dest/'ASSET-PROVENANCE.json').write_text(json.dumps(dict(revision=sys.argv[2],checkpoint='F03',photos=records,note='Six real photographs from verified acquisition; no generated imagery.'),indent=2))
print('F03 packaged with six verified local photographs.')
