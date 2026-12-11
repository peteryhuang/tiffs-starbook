import {transition} from './starbook.mjs';
export const DATABASE = 'projects/tiffs-starbook-pyh/databases/starbook';
export const DOCUMENT = `${DATABASE}/documents/starbooks/peter-and-tiff`;
const endpoint = 'https://firestore.googleapis.com/v1/';
const roleFor = view => view === 'peter' ? 'admin' : 'recipient';
const visible = (state,view) => {const {requests,...rest}=state; return {...rest,role:roleFor(view)};};
const validCounter = n => Number.isSafeInteger(n) && n >= 0;
export function validateState(s) {
  if(!s || !validCounter(s.balance) || !validCounter(s.earned) || s.balance>s.earned || !Array.isArray(s.events) || !Array.isArray(s.rewards) || !Array.isArray(s.requests)) throw Error('The saved starbook is invalid. Please contact Peter.');
  return s;
}
export class BrowserStore {
  constructor(transport=(...args)=>fetch(...args)) {this.transport=transport;}
  async read() {
    const r=await this.transport(endpoint+DOCUMENT,{cache:'no-store'});
    if(r.status===404) throw Error('The saved starbook is missing. Please contact Peter; no empty replacement was created.');
    if(!r.ok) throw Error('Could not load Firebase. Check your connection and try again.');
    const d=await r.json();
    return {state:validateState(JSON.parse(d.fields.stateJson.stringValue)),version:d.updateTime};
  }
  async write(state,version) {
    validateState(state);
    if(!version) throw Error('Reload the starbook before saving.');
    const stateJson=JSON.stringify(state);
    if(new TextEncoder().encode(stateJson).length>900000) throw Error('The starbook is full. Please archive older history before adding more.');
    const r=await this.transport(endpoint+DATABASE+'/documents:commit',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({writes:[{
        update:{name:DOCUMENT,fields:{stateJson:{stringValue:stateJson},balance:{integerValue:String(state.balance)},lifetimeStars:{integerValue:String(state.earned)},eventCount:{integerValue:String(state.events.length)}}},
        updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}],
        currentDocument:{updateTime:version}
      }]})
    });
    if(r.status===409||r.status===412)return false;
    if(!r.ok) {
      const e=await r.json().catch(()=>({}));
      if(['FAILED_PRECONDITION','ABORTED'].includes(e.error?.status)) return false;
      throw Error('Firebase could not save this change. Please try again.');
    }
    return true;
  }
  async apply(action,view) {
    for(let attempt=0;attempt<8;attempt++) {
      const current=await this.read();
      if(current.state.requests.includes(action.requestId)) return visible(current.state,view);
      const next=transition(current.state,action,roleFor(view));
      if(await this.write(next,current.version)) return visible(next,view);
    }
    throw Error('Someone else just updated the book. Please try again.');
  }
}
const store=new BrowserStore();
export const readStarbook=async view=>visible((await store.read()).state,view);
export const updateStarbook=(action,view)=>store.apply(action,view);
