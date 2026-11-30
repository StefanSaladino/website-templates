import test from 'node:test';
import assert from 'node:assert/strict';
import {START,END,journeyProgress,pose} from '../src/journey.mjs';
test('geometric limits and reversible progress',()=>{for(const h of [390,568,844,900,1080]){assert.equal(journeyProgress(h*START,h),0);assert.equal(journeyProgress(h*END,h),1);for(let i=0;i<=1000;i++){const e=h*(START-(START-END)*i/1000);assert(Math.abs(journeyProgress(e,h)-i/1000)<1e-12)}}});
test('same rigid photo pose at each exact endpoint',()=>{const a={x:180,y:440,w:300,angle:-8},b={x:210,y:180,w:350,angle:5};assert.deepEqual(pose(a,b,0),{...a,shadow:1});assert.deepEqual(pose(a,b,1),{...b,shadow:0});for(let i=0;i<=1000;i++){const p=i/1000,q=pose(a,b,p);assert(q.w>=a.w&&q.w<=b.w);assert(q.angle>=a.angle&&q.angle<=b.angle);assert.deepEqual(q,pose(a,b,p))}});
