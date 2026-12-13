const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function worker(overrides={}){
  const listeners={};
  vm.runInNewContext(fs.readFileSync(path.join(root,'admin-sw.js'),'utf8'),{URL,self:{location:{origin:'https://example.test'},skipWaiting:async()=>{},addEventListener:(type,fn)=>listeners[type]=fn},...overrides});
  return listeners;
}
test('manifest launches admin standalone and PNG sizes match declarations',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'admin.webmanifest'),'utf8'));
  assert.equal(manifest.start_url,'/admin.html');assert.equal(manifest.display,'standalone');
  for(const icon of manifest.icons){const data=fs.readFileSync(path.join(root,icon.src));assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(`${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`,icon.sizes);}
});
test('worker never handles API, authenticated requests, submissions or applicant page',()=>{
  const listeners=worker();
  for(const [route,method,authorized] of [['/api/applications','GET',false],['/api/login','POST',false],['/admin.html','GET',true],['/','GET',false],['/admin.html?private=1','GET',false]]){
    let handled=false;
    listeners.fetch({request:{url:'https://example.test'+route,method,headers:{has:()=>authorized}},respondWith(){handled=true;}});
    assert.equal(handled,false,route);
  }
});
test('offline fallback serves only the static admin shell',async()=>{
  const saved={shell:true};let response;
  const listeners=worker({fetch:async()=>{throw Error('offline');},caches:{open:async()=>({match:async()=>saved})}});
  listeners.fetch({request:{url:'https://example.test/admin.html',method:'GET',headers:{has:()=>false}},respondWith(value){response=value;}});
  assert.equal(await response,saved);
});
test('installation caches static files only',async()=>{
  let wait,files;
  const listeners=worker({caches:{open:async()=>({addAll:async values=>{files=values;}})}});
  listeners.install({waitUntil(value){wait=value;}});
  await wait;
  assert.ok(files.includes('/admin.html'));assert.ok(files.every(file=>!file.startsWith('/api/')&&!file.includes('applications')));
  for(const file of files)assert.ok(fs.existsSync(path.join(root,file)),file);
});
