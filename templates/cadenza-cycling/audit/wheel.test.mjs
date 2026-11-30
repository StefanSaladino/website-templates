import test from 'node:test';import assert from 'node:assert/strict';
import {wheelFromRect,FRONT_WHEEL,iris,coverRadius} from '../src/motion.mjs';
test('front wheel maps to measured inner tire in exact photograph',()=>{const q=wheelFromRect({left:0,top:0,width:1600,height:1067},{width:1600,height:1067});assert.equal(q.x,1260);assert.equal(q.y,738);assert.equal(q.r,268)});
test('contain letterboxing and uniform scaling preserve the measured circular wheel',()=>{const q=wheelFromRect({left:10,top:20,width:800,height:600},{width:1600,height:1067});assert.equal(q.x,640);assert.equal(q.y,20+(600-533.5)/2+369);assert.equal(q.r,134)});
test('all viewport corners covered at portal end',()=>{for(const [w,h] of [[320,568],[390,844],[844,390],[1440,900]]){const q=iris({x:w*.7,y:h*.6,r:w*.1},{w,h},1);assert(q.r>coverRadius(q.x,q.y,w,h))}});
