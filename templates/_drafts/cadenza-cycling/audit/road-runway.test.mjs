import test from 'node:test';import assert from 'node:assert/strict';
import {ROAD_START,RUNWAY,speedPosition,roadParallax} from '../src/road-runway.mjs';
import {DOWN,UP} from '../src/motion.mjs';
test('speed triggers just after full iris coverage and leaves a long pinned runway',()=>{let down=0,up=0;for(let f=0;f<4;f+=.001){if(!down&&speedPosition(f)>=DOWN)down=f;if(!up&&speedPosition(f)>=UP)up=f}assert(down>ROAD_START&&down<1.10);assert(up>ROAD_START&&up<down);assert(RUNWAY-1-down>1.9)});
test('foreground parallax is restrained and reversible, independent of time',()=>{assert(Math.abs(roadParallax(0))===0);assert(Math.abs(roadParallax(ROAD_START))===0);assert.equal(roadParallax(3),-24);let prev=0;for(let i=0;i<=400;i++){let x=roadParallax(i/100);assert(x<=prev+1e-12&&x>=-24);prev=x}});
