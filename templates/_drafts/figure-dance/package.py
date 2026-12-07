import json, hashlib, sys, pathlib, shutil
src=pathlib.Path('templates/_drafts/figure-dance/'); dest=pathlib.Path(sys.argv[1]); prior=json.loads((dest/'ASSET-PROVENANCE.json').read_text()); records=prior['photos']; expected={'lift':10273400,'duet':10273381,'bend':10273377,'rise':10273408,'hold':10273402,'overhead':10273336}
assert {r['role']:r['id'] for r in records}==expected
for r in records:
 b=(dest/r['localFile']).read_bytes(); assert hashlib.sha256(b).hexdigest()==r['derivativeSha256']
for f in ['index.html','style.css','motion.mjs','study.mjs','work/index.html']:
 (dest/f).parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(src/f,dest/f)
(dest/'ASSET-PROVENANCE.json').write_text(json.dumps(dict(revision=sys.argv[2],checkpoint='F04',photos=records,note='Six verified local photographs, no generated imagery; restored manually traced foreground mask.'),indent=2))
print('F04 packaged with six hash-verified permanent local photographs.')
