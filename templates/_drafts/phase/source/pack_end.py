"""python pack_end.py CALM CALMHI SITE   swaps the last pictures, from FIRST on, for the ones without loose bubbles; the page draws those bubbles itself"""
import sys,re,json,os,io,numpy as np
from PIL import Image
calm,hi,site=sys.argv[1:4];sys.argv=['pack.py',calm,site,'44']
import pack as K
FIRST=688;s=open(site+'/map.js').read();m=re.search(r'const film=(\{.*?\});\n',s,re.S);M=json.loads(m.group(1));n=len(M['at']);new={}
for i in range(FIRST,n):
    assert os.path.exists(f'{calm}/{i:04}.npy'),i;_,y,b,_=K.one(i);M['skip'][i]=y;new[i]=b
for g in range(FIRST//24*4,len(M['banks'])):
    run,k=divmod(g,4);ids=[i for i in range(run*24+k,min(n,(run+1)*24),4)]
    if not ids:continue
    p=f'{site}/film/{g}.bin';d=open(p,'rb').read();e=M['banks'][g][1];out=b'';ends=[0]
    for q,i in enumerate(ids):out+=new.get(i,d[e[q]:e[q+1]]);ends.append(len(out))
    open(p,'wb').write(out);M['banks'][g]=[len(ids),ends]
M['held']=M['held'][:FIRST-1]+'0'*(len(M['held'])-FIRST+1);M['loose']=FIRST
open(site+'/map.js','w').write(s[:m.start(1)]+json.dumps(M,separators=(',',':'))+s[m.end(1):])
sys.argv=['x',hi,site,'72']
import pack_fine as F
for i in range(FIRST,n,2):
    p=f'{hi}/{i:04}.npy';
    if not os.path.exists(p):print('no sharp',i);continue
    Image.fromarray(F.crisp(F.develop(p),1.1,15)[F.M['skip'][i]*3//2:]).save(f'{site}/sharp/{i}.webp','WEBP',quality=72,method=6,use_sharp_yuv=True)
print('last pictures',n-FIRST,'from',M['at'][FIRST],'film',sum(os.path.getsize(f'{site}/film/{f}') for f in os.listdir(site+'/film'))/1e6,'MB')
