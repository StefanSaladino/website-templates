import hashlib,json,pathlib
p=pathlib.Path('templates/_drafts/dimora/photos')
d=json.loads((p/'provenance.json').read_text())
assert len(d['photos'])==6
files=[]
for f in d['photos']:
 path=p/(f['id']+'.webp')
 assert hashlib.sha256(path.read_bytes()).hexdigest()==f['derivativeSha256'],path.name
 assert f['derivativeLicense']=='CC BY-SA 3.0'
 assert path.stat().st_size<2*1024*1024,path.name
 files.append(path)
assert set(files)==set(p.glob('*.webp'))
total=sum(f.stat().st_size for f in files)
assert total<8*1024*1024
print('PASS source integrity, six photos, total bytes',total)
