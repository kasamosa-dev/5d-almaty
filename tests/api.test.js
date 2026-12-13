const {test,afterEach}=require('node:test');
const assert=require('node:assert/strict');
const applications=require('../api/applications');
const login=require('../api/login');
const originalFetch=global.fetch;
const info={operator:'5D-Almaty',retention:'Test retention',version:'2026-12-13-v1'};
function setFetch(fn){global.fetch=async(url,options)=>url.endsWith('/membership_public_config')?response(200,info):fn(url,options);}
afterEach(()=>{global.fetch=originalFetch;});
Object.assign(process.env,{SUPABASE_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-public',OPERATOR_NAME:'Test operator',RETENTION_POLICY:'Test retention'});
const valid={name:' Test User ',phone:'+7 700 000 0000',email:'test@example.com',consent:true,requestId:'12345678-1234-4234-8234-123456789abc',privacyVersion:'2026-12-13-v1'};
async function call(fn,method,body,extra={}){const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(s){this.statusCode=s;return this;},json(v){this.data=v;return this;}};await fn({method,body,headers:{'content-type':'application/json',host:'localhost',...extra},query:{}},res);return res;}
const response=(status,data)=>({ok:status<300,status,text:async()=>data?JSON.stringify(data):''});
test('submission writes validated data without returning private data',async()=>{let payload;setFetch(async(url,options)=>{payload=JSON.parse(options.body);assert.equal(options.headers.apikey,'test-public');return response(200);});const res=await call(applications,'POST',valid);assert.equal(res.statusCode,201);assert.equal(payload.applicant_name,'Test User');assert.equal(payload.status,undefined);assert.deepEqual(res.data,{ok:true});});
test('invalid input and missing consent never reach database',async()=>{setFetch(()=>{throw Error('Should not fetch');});for(const patch of [{consent:false},{email:'bad'},{name:' '},{phone:'abc'},{website:'spam'},{privacyVersion:'old'}]){const res=await call(applications,'POST',{...valid,...patch});assert.equal(res.statusCode,400);}});
test('cross-origin requests rejected',async()=>{const res=await call(applications,'POST',valid,{origin:'https://attacker.example'});assert.equal(res.statusCode,403);});
test('anonymous cannot read list',async()=>{const res=await call(applications,'GET');assert.equal(res.statusCode,401);});
test('ordinary signed-in user cannot read list',async()=>{setFetch(async()=>response(200,{app_metadata:{},user_metadata:{role:'membership_admin'}}));const res=await call(applications,'GET',null,{authorization:'Bearer ordinary'});assert.equal(res.statusCode,403);});
test('admin reads through RLS token, not service secret',async()=>{let count=0;setFetch(async(url,options)=>{assert.equal(options.headers.Authorization,'Bearer admin-token');assert.equal(options.headers.apikey,'test-public');return ++count===1?response(200,{app_metadata:{role:'membership_admin'}}):response(200,[]);});const res=await call(applications,'GET',null,{authorization:'Bearer admin-token'});assert.equal(res.statusCode,200);assert.deepEqual(res.data,{items:[],hasMore:false});});
test('database failure is not reported as success',async()=>{setFetch(async()=>response(500,{message:'internal details'}));const res=await call(applications,'POST',valid);assert.equal(res.statusCode,503);assert.ok(!res.data.error.includes('internal details'));});
test('idempotent retry returns success for existing request UUID',async()=>{setFetch(async()=>response(200));const res=await call(applications,'POST',valid);assert.equal(res.statusCode,201);});
test('non-admin login does not release access token',async()=>{setFetch(async()=>response(200,{access_token:'hidden',user:{app_metadata:{}}}));const res=await call(login,'POST',{email:'user@example.com',password:'test-only'});assert.equal(res.statusCode,403);assert.equal(res.data.access_token,undefined);});
test('invalid admin state cannot be saved',async()=>{setFetch(async()=>response(200,{app_metadata:{role:'membership_admin'}}));const res=await call(applications,'PATCH',{id:valid.requestId,status:'invalid'},{authorization:'Bearer admin-token'});assert.equal(res.statusCode,400);});
