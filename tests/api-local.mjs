import assert from 'node:assert/strict';
const base='http://127.0.0.1:4173';
async function post(view,action){const r=await fetch(base+'/api/starbook?view='+view,{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify({requestId:crypto.randomUUID(),...action})});return {status:r.status,data:await r.json()}}
const state=await (await fetch(base+'/api/starbook?view=peter')).json();
const reward=await post('peter',{type:'reward',title:'Concurrency test',cost:state.balance,stock:1});
const id=reward.data.rewards.at(-1).id;
const results=await Promise.all([post('tiff',{type:'redeem',id,cost:state.balance}),post('tiff',{type:'redeem',id,cost:state.balance})]);
assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
const saved=await (await fetch(base+'/api/starbook?view=tiff')).json();
assert.equal(saved.balance,0);
assert.equal(saved.events.filter(e=>e.rewardId===id).length,1);
const wrongView=await post('tiff',{type:'award',amount:1});assert.equal(wrongView.status,400);
const invalidOrigin=await fetch(base+'/api/starbook?view=peter',{method:'POST',headers:{origin:'https://example.com'},body:'{}'});assert.equal(invalidOrigin.status,403);
console.log('PASS: concurrent redemption, role-specific controls, origin validation, shared persistence');
