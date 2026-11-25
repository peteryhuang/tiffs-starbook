const encoder = new TextEncoder();
const base64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
let cachedToken;
async function accessToken(secret) {
  if (cachedToken && cachedToken.secret === secret && cachedToken.until > Date.now()) return cachedToken.token;
  const credentials = JSON.parse(secret);
  if (credentials.project_id !== 'tiffs-starbook-pyh') throw new Error('Unexpected Firebase credential project.');
  const now = Math.floor(Date.now()/1000);
  const head = base64url(encoder.encode(JSON.stringify({alg:'RS256',typ:'JWT'})));
  const body = base64url(encoder.encode(JSON.stringify({iss:credentials.client_email,scope:'https://www.googleapis.com/auth/datastore',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})));
  const pem = credentials.private_key.replace(/-----[^-]+-----/g,'').replace(/\s/g,'');
  const key = await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,encoder.encode(`${head}.${body}`));
  const response = await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:`${head}.${body}.${base64url(new Uint8Array(signature))}`})});
  if (!response.ok) throw new Error('Firebase authentication failed. Your changes were not saved.');
  const result = await response.json();
  cachedToken = {secret,token:result.access_token,until:Date.now()+(result.expires_in-120)*1000};
  return result.access_token;
}
export class FirestoreStore {
  constructor({tokenProvider,documentPath='starbooks/peter-and-tiff',transport=fetch}) {this.tokenProvider=tokenProvider;this.documentPath=documentPath;this.transport=transport;this.base='https://firestore.googleapis.com/v1/projects/tiffs-starbook-pyh/databases/starbook';}
  async request(url,options={}) {
    const token=await this.tokenProvider();
    return this.transport(url,{...options,headers:{'Authorization':`Bearer ${token}`,'Content-Type':'application/json',...options.headers}});
  }
  async read() {
    const response=await this.request(`${this.base}/documents/${this.documentPath}`);
    if(response.status===404)return null;
    if(!response.ok)throw new Error('Firebase is unavailable. Please try again; no local-only changes were saved.');
    const document=await response.json();
    const state=JSON.parse(document.fields.stateJson.stringValue);
    if(!Array.isArray(state.events)||!Array.isArray(state.rewards)||!Array.isArray(state.requests)||!Number.isSafeInteger(state.balance)||!Number.isSafeInteger(state.earned))throw new Error('The Firebase record is invalid. Please contact Peter.');
    return {state,version:document.updateTime};
  }
  async write(state,version) {
    const stateJson=JSON.stringify(state);
    if(encoder.encode(stateJson).length>900000)throw new Error('The starbook is full. Please export and archive older history before adding more.');
    const name=`projects/tiffs-starbook-pyh/databases/starbook/documents/${this.documentPath}`;
    const response=await this.request(`${this.base}/documents:commit`,{method:'POST',body:JSON.stringify({writes:[{update:{name,fields:{stateJson:{stringValue:stateJson},balance:{integerValue:String(state.balance)},lifetimeStars:{integerValue:String(state.earned)},eventCount:{integerValue:String(state.events.length)},updatedAt:{timestampValue:new Date().toISOString()}}},currentDocument:version?{updateTime:version}:{exists:false}}]})});
    if(response.status===409||response.status===412)return false;
    if(!response.ok){const error=await response.json().catch(()=>({}));if(error.error?.status==='FAILED_PRECONDITION'||error.error?.status==='ALREADY_EXISTS'||error.error?.status==='ABORTED')return false;throw new Error('Firebase could not save this change. Please try again.');}
    return true;
  }
}
export function hostedFirestore(secret) {
  if(!secret)throw new Error('Firebase server credentials have not been configured.');
  return new FirestoreStore({tokenProvider:()=>accessToken(secret)});
}
