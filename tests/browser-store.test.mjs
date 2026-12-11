import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BrowserStore, DOCUMENT, DATABASE} from '../lib/browser-store.mjs';
import {initialState,transition} from '../lib/starbook.mjs';
function fixture() {
 let state=transition(initialState(),{type:'award',amount:10,requestId:'award'},'admin');
 state=transition(state,{type:'reward',title:'Tea',cost:10,stock:1,requestId:'reward'},'admin');
 let version=1,writes=0;
 const transport=async(url,options={})=>{
  assert.equal(options.headers?.Authorization,undefined);
  if(!options.method) return Response.json({fields:{stateJson:{stringValue:JSON.stringify(state)}},updateTime:String(version)});
  assert.equal(url,`https://firestore.googleapis.com/v1/${DATABASE}/documents:commit`);
  const w=JSON.parse(options.body).writes[0];
  assert.equal(w.update.name,DOCUMENT);
  assert.deepEqual(w.updateTransforms,[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]);
  if(w.currentDocument.updateTime!==String(version)) return Response.json({error:{status:'FAILED_PRECONDITION'}},{status:400});
  state=JSON.parse(w.update.fields.stateJson.stringValue);version++;writes++;
  return Response.json({});
 };
 return {store:new BrowserStore(transport),get state(){return state},get writes(){return writes}};
}
test('concurrent redemptions refetch and never spend the same stars twice',async()=>{
 const f=fixture();const results=await Promise.allSettled(['a','b'].map(requestId=>f.store.apply({type:'redeem',id:'reward',cost:10,requestId},'tiff')));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(f.state.balance,0);assert.equal(f.state.rewards[0].stock,0);assert.equal(f.state.events.filter(e=>e.type==='redeem').length,1);
});
test('duplicate retry returns original outcome with no extra write',async()=>{
 const f=fixture(),action={type:'redeem',id:'reward',cost:10,requestId:'same'};
 await f.store.apply(action,'tiff');const result=await f.store.apply(action,'tiff');
 assert.equal(f.writes,1);assert.equal(result.balance,0);assert.equal(result.role,'recipient');assert.equal(result.requests,undefined);
});
test('missing or inaccessible Firebase never creates or falls back to local data',async()=>{
 for(const status of [404,403,500]) {let calls=0;const s=new BrowserStore(async()=>{calls++;return new Response('',{status})});await assert.rejects(s.apply({type:'award',amount:1,requestId:'x'},'peter'));assert.equal(calls,1);}
});
test('stale prices and UI recipient awards are rejected',async()=>{
 const f=fixture();await assert.rejects(f.store.apply({type:'redeem',id:'reward',cost:9,requestId:'x'},'tiff'));await assert.rejects(f.store.apply({type:'award',amount:1,requestId:'y'},'tiff'));assert.equal(f.writes,0);
});
test('failed write produces error rather than success',async()=>{
 const s=new BrowserStore(async()=>Response.json({error:{status:'PERMISSION_DENIED'}},{status:403}));await assert.rejects(s.write(initialState(),'1'),/could not save/);
});
