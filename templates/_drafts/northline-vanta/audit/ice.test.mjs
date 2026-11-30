import test from 'node:test';import assert from 'node:assert/strict';import {iceState} from '../src/ice.mjs';import {campaignFrame} from '../src/campaign.mjs';
const f=(p,t,d)=>iceState(p,t,d,680,620,campaignFrame(p,t,680,620,[.406,.4]));
test('spray is gated to drive and vanishes at settlement and recovery',()=>{assert.equal(f(.66,0,1).strength,0);assert.equal(f(.66,1,1).strength,0);assert.equal(f(.95,.55,1).strength,0);assert.ok(f(.66,.55,1).strength>.5);assert.equal(f(.66,.55,1).sign,-1);assert.equal(f(.66,.55,-1).sign,1);assert.ok(f(.66,.55,1).anchor.x<f(.66,.55,-1).anchor.x)});
