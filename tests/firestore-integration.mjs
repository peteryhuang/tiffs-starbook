import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {FirestoreStore} from '../lib/firestore-store.mjs';
import {initialState,transition} from '../lib/starbook.mjs';
const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const documentPath=`verification/test-${crypto.randomUUID()}`;
const store=new FirestoreStore({tokenProvider:async()=>token,documentPath});
const apply=async(action,role='admin')=>{
 for(let i=0;i<8;i++){
  const current=await store.read();
  const next=transition(current.state,action,role);
  if(await store.write(next,current.version))return next;
 }
 throw Error('contention');
};
try {
 assert.equal(await store.read(),null);
 assert.equal(await store.write(initialState(),null),true);
 assert.equal(await store.write(initialState(),null),false);
 await apply({type:'award',amount:10,note:'Temporary persistence verification',requestId:'award'});
 await apply({type:'reward',title:'Temporary verification reward',cost:5,stock:null,requestId:'reward'});
 const redeem={type:'redeem',id:'reward',cost:5,requestId:'redemption'};
 await apply(redeem,'recipient');await apply(redeem,'recipient');
 assert.equal((await store.read()).state.balance,5);
 const results=await Promise.allSettled([apply({...redeem,requestId:'concurrent-a'},'recipient'),apply({...redeem,requestId:'concurrent-b'},'recipient')]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const newReader=new FirestoreStore({tokenProvider:async()=>token,documentPath});
 const saved=await newReader.read();
 assert.equal(saved.state.balance,0);assert.equal(saved.state.earned,10);
 assert.equal(saved.state.events.filter(e=>e.type==='redeem').length,2);
 console.log('PASS: Firebase saved and reloaded awards, rewards and history; duplicate requests and concurrent redemptions did not overspend.');
} finally {
 const current=await store.read();
 if(current){const r=await store.request(`${store.base}/documents/${documentPath}?currentDocument.updateTime=${encodeURIComponent(current.version)}`,{method:'DELETE'});assert.ok(r.ok,'Test-record cleanup failed');}
 console.log('Temporary verification document removed.');
}
