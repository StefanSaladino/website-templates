import json,pathlib,shutil,os
P=pathlib.Path
shots=P(os.environ["WORK"])/"frames"
dst=P(".")
(dst/"film").mkdir(exist_ok=True)
idx=[]
for group in range(23):
 for bank in range(3):
  data=bytearray()
  table=[0]
  for i in range(6):
   frame=group*18+3*i+bank
   b=(shots/f'{frame:03}.webp').read_bytes()
   assert b[:4]==b'RIFF' and len(b)==int.from_bytes(b[4:8],'little')+8
   data.extend(b)
   table.append(len(data))
  idx.append(table)
  (dst/f'film/{group*3+bank}.bin').write_bytes(data)
(dst/'map.js').write_text('const offsets='+json.dumps(idx,separators=(',',':'))+';\n')
for i,key in [(0,'open'),(413,'serve')]:
 shutil.copyfile(shots/f'{i:03}.webp',dst/f'{key}.webp')
