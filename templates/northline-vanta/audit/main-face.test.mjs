import test from 'node:test';import assert from 'node:assert/strict';import {deriveMainFace,cleanAccentMask,recolourPhoto,emptyPalette,setZone} from '../src/colour.mjs';
test('main material can be coloured independently, preserving dark marks, accent masks and alpha',()=>{const source=new Uint8ClampedArray([240,240,240,255,170,170,170,255,20,20,20,255,240,240,240,255,255,255,255,0,210,40,40,255]),accent=new Uint8Array([0,0,0,255,0,0]),base=deriveMainFace(source,{'zone-1':accent}),m={'main-face':base,'zone-1':accent};assert.deepEqual([...base],[255,255,0,0,0,0]);const p=setZone(emptyPalette(),'main-face','#ba1727'),a=recolourPhoto(source,m,p);assert.ok(a[0]>a[1]*2&&a[4]>a[5]*2);assert.ok(a[0]>a[4]);assert.deepEqual([...a.slice(8)],[...source.slice(8)]);const b=recolourPhoto(source,m,setZone(p,'zone-1','#174ba5'));assert.deepEqual([...b.slice(0,8)],[...a.slice(0,8)]);assert.ok(b[14]>b[12]);assert.deepEqual(recolourPhoto(source,m,emptyPalette()),source);});

test('isolated accent noise does not produce white pinholes; real accent edges stay protected',()=>{const w=15,h=15,n=w*h,src=new Uint8ClampedArray(n*4),raw=new Uint8Array(n);
 for(let i=0;i<n;i++){src.set([235,235,235,255],i*4);if(i%13===0)raw[i]=3;}
 for(let y=0;y<h;y++)for(let x=10;x<w;x++)raw[y*w+x]=255;
 raw[7*w+6]=255;raw[7*w+12]=0;
 const clean=cleanAccentMask(raw,w,h),face=deriveMainFace(src,{'zone-1':clean},w,h);
 assert.equal(clean[7*w+6],0);assert.equal(clean[7*w+12],255);
 const out=recolourPhoto(src,{'main-face':face,'zone-1':clean},setZone(emptyPalette(),'main-face','#174ba5'));
 for(let y=2;y<h-2;y++)for(let x=2;x<9;x++){const i=(y*w+x)*4;assert.ok(out[i+2]>out[i]+70);assert.ok(out[i]<55);}
 for(let y=2;y<h-2;y++)for(let x=11;x<w-1;x++){const i=(y*w+x)*4;assert.deepEqual([...out.slice(i,i+4)],[235,235,235,255]);}
});
