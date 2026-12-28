import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculate,data} from './resources-data.mjs';
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
for(const industry of data.industries){
 for(const channel of ['google','meta']){
  const r=calculate({id:industry.id,channel,target:20,budget:3500});
  assert.equal(r.low,20*industry[channel][0]);
  assert.equal(r.high,20*industry[channel][1]);
  assert.equal(r.lowEvents,Math.floor(3500/r.hi));
  assert.equal(r.highEvents,Math.floor(3500/r.lo));
 }
}
const r=calculate({id:'basement-finishing',budget:3500,target:20,profit:5000,qualificationRate:50,closeRate:20});
assert.deepEqual([r.low,r.high,r.lowEvents,r.highEvents,r.midEvents,r.qualified,r.customers,r.mediaCAC,r.allInCAC,r.margin,r.monthlyContribution],[2000,5000,14,35,20,10,2,1750,2175,2825,5650]);
approx(r.allInBreakEven,457.5);assert.equal(r.breakEven,500);
for(const values of [{budget:0},{qualificationRate:0},{closeRate:0}]){
 const zero=calculate({id:'basement-finishing',profit:4000,...values});
 assert.equal(zero.customers,0);assert.equal(zero.mediaCAC,null);assert.equal(zero.allInCAC,null);assert.equal(zero.margin,null);assert.equal(zero.monthlyContribution,-zero.total);
}
const purchase=calculate({id:'fashion-apparel',qualificationRate:0,closeRate:0});
assert.equal(purchase.customers,purchase.midEvents);
const historical=calculate({overrideLow:75,overrideHigh:125,budget:2000,target:20,otherCosts:200});
assert.equal(historical.low,1500);assert.equal(historical.high,2500);assert.equal(historical.midEvents,20);
assert.equal(calculate({overrideLow:125,overrideHigh:75}).override,false);
const csv=readFileSync(new URL('./resources-benchmarks.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1);
assert.equal(csv.length,data.industries.length);
for(let i=0;i<csv.length;i++){const a=csv[i].slice(1,-1).split('","');const industry=data.industries[i];assert.equal(a[0],industry.name);for(const [c,offset] of [['google',3],['meta',7]])assert.deepEqual(a.slice(offset,offset+4).map(Number),[...industry[c],...industry[c].map(n=>n*20)]);}
console.log('PASS: all '+data.industries.length+' industries × 2 channels, qualification, purchase, zero spend/conversion, override and CSV consistency');
