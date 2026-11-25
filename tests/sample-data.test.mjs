import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../lib/starbook.mjs';
import {withSampleData} from '../lib/sample-data.mjs';
test('sample fixture is balanced across dates and seeds only once',()=>{
 const s=withSampleData(initialState());
 assert.equal(s.earned,10);assert.equal(s.balance,5);
 assert.equal(s.events.filter(e=>e.type==='award').length,10);
 assert.equal(s.events.filter(e=>e.type==='redeem').length,5);
 assert.equal(new Set(s.events.filter(e=>e.type==='redeem').map(e=>e.rewardId)).size,5);
 let balance=0;
 for(const e of [...s.events].reverse()){balance+=e.type==='award'?e.amount:-e.amount;assert.ok(balance>=0)}
 assert.equal(balance,s.balance);assert.equal(withSampleData(s),s);
});
test('sample data preserves existing real records and balances',()=>{
 const old={...initialState(),balance:8,earned:8,events:[{id:'real',type:'award',amount:8,date:'2026-11-24T00:00:00.000Z'}]};
 const s=withSampleData(old);assert.equal(s.balance,13);assert.equal(s.earned,18);assert.ok(s.events.some(e=>e.id==='real'));assert.equal(old.events.length,1);
});
