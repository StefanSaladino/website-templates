import json, hashlib, sys, pathlib, shutil
src=pathlib.Path('templates/_drafts/figure-dance/'); archive=pathlib.Path(sys.argv[1]); dest=pathlib.Path(sys.argv[2]); dest.mkdir(parents=True,exist_ok=True); (dest/'assets').mkdir(exist_ok=True)
ledger=json.loads((archive/'acquisition.json').read_text()); selected={'10273400':'lift','10273381':'duet'}; records=[]
for ident,name in selected.items():
 r=next(x for x in ledger if str(x['id'])==ident); b=(archive/'photos'/(ident+'.webp')).read_bytes(); assert hashlib.sha256(b).hexdigest()==r['derivativeSha256']; (dest/'assets'/(name+'.webp')).write_bytes(b); records.append(dict(r,localFile='assets/'+name+'.webp',role=name))
for f in ['index.html','style.css','motion.mjs']: shutil.copyfile(src/f,dest/f)
(dest/'ASSET-PROVENANCE.json').write_text(json.dumps(dict(revision=sys.argv[3],checkpoint='F01',photos=records,note='Independent real photographs; CSS layer traces original subject. No generated image.'),indent=2))
print('F01 packaged from exact verified originals/derivatives.')
