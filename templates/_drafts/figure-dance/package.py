import json, hashlib, sys, pathlib, shutil
src=pathlib.Path('templates/_drafts/figure-dance/'); dest=pathlib.Path(sys.argv[1]); prior=json.loads((dest/'ASSET-PROVENANCE.json').read_text()); records=prior['photos']; expected={'lift':10273400,'duet':10273381}
assert {r['role']:r['id'] for r in records}==expected
for r in records:
 b=(dest/r['localFile']).read_bytes(); assert hashlib.sha256(b).hexdigest()==r['derivativeSha256'],r['localFile']
for f in ['index.html','style.css','motion.mjs']: shutil.copyfile(src/f,dest/f)
(dest/'ASSET-PROVENANCE.json').write_text(json.dumps(dict(revision=sys.argv[2],checkpoint='F02',photos=records,note='Exact previously acquired real photographs, verified local derivatives. No generated image.'),indent=2))
print('F02 packaged with durable hash-verified photos.')
