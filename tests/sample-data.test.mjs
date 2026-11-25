import {test} from 'node:test';
import assert from 'node:assert/strict';
import {removeSampleData} from '../lib/sample-data.mjs';
const sample={balance:5,earned:10,rewards:[{id:'sample',sample:true}],events:[{id:'sample-award',type:'award',amount:10,sample:true},{id:'sample-redeem',type:'redeem',amount:5,status:'ready',sample:true}],requests:[],sampleDataVersion:1};
test('removes preview records and resets a sample-only book once',()=>{
 const s=removeSampleData(sample);assert.equal(s.balance,0);assert.equal(s.earned,0);assert.deepEqual(s.events,[]);assert.deepEqual(s.rewards,[]);assert.equal(removeSampleData(s),s);assert.equal(sample.events.length,2);
});
test('preserves real awards, redemptions, refunds, reversals, and rewards',()=>{
 const s=removeSampleData({...sample,rewards:[...sample.rewards,{id:'real-reward'}],events:[...sample.events,{id:'a',type:'award',amount:20},{id:'b',type:'award',amount:3,reversed:true},{id:'c',type:'redeem',amount:7,status:'fulfilled'},{id:'d',type:'redeem',amount:4,status:'refunded'}]});
 assert.equal(s.earned,20);assert.equal(s.balance,13);assert.equal(s.events.length,4);assert.deepEqual(s.rewards,[{id:'real-reward'}]);
});
test('honors real redemptions funded by sample stars without negative balance',()=>{
 const s=removeSampleData({...sample,events:[...sample.events,{id:'real',type:'redeem',amount:2,status:'ready'}]});assert.equal(s.balance,0);assert.equal(s.events[0].id,'real');
});
