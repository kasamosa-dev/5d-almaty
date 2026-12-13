'use strict';
class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
function settings(){
  const env=process.env;
  if(!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY || !env.SUPABASE_SECRET_KEY) throw new HttpError(503,'신청 시스템 연결 준비 중입니다. WhatsApp으로 문의해 주세요.');
  return {url:env.SUPABASE_URL.replace(/\/$/,''),key:env.SUPABASE_PUBLISHABLE_KEY,secret:env.SUPABASE_SECRET_KEY};
}
function privacy(){return {operator:process.env.OPERATOR_NAME||'',retention:process.env.RETENTION_POLICY||'',version:'2026-12-13-v1'};}
function body(req){
  if(!String(req.headers['content-type']||'').startsWith('application/json')) throw new HttpError(415,'JSON 요청만 허용됩니다.');
  const value=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(!value || typeof value!=='object' || Array.isArray(value) || Buffer.byteLength(JSON.stringify(value))>8192) throw new HttpError(400,'입력 내용을 확인해 주세요.');
  return value;
}
function sameOrigin(req){
  const origin=req.headers.origin;
  if(origin){
    let host;
    try{host=new URL(origin).host;}catch{throw new HttpError(403,'허용되지 않은 요청입니다.');}
    if(host!==req.headers.host) throw new HttpError(403,'허용되지 않은 요청입니다.');
  }
  if(req.headers['sec-fetch-site']==='cross-site') throw new HttpError(403,'허용되지 않은 요청입니다.');
}
async function upstream(route,{token,secret=false,method='GET',data,prefer}={}){
  const s=settings();
  const headers={apikey:secret?s.secret:s.key,'Content-Type':'application/json'};
  if(token) headers.Authorization=`Bearer ${token}`;
  else if(secret && s.secret.startsWith('eyJ')) headers.Authorization=`Bearer ${s.secret}`;
  if(prefer) headers.Prefer=prefer;
  const response=await fetch(s.url+route,{method,headers,body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(12000)});
  const text=await response.text();
  let result;try{result=text?JSON.parse(text):null;}catch{result=null;}
  return {ok:response.ok,status:response.status,data:result};
}
async function admin(req){
  const token=String(req.headers.authorization||'').match(/^Bearer (.+)$/)?.[1];
  if(!token) throw new HttpError(401,'관리자 로그인이 필요합니다.');
  const user=await upstream('/auth/v1/user',{token});
  if(!user.ok) throw new HttpError(401,'로그인 시간이 만료되었습니다. 다시 로그인해 주세요.');
  if(user.data?.app_metadata?.role!=='membership_admin') throw new HttpError(403,'관리자 권한이 없습니다.');
  return token;
}
function handler(fn){return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  try{sameOrigin(req);await fn(req,res);}catch(error){
    const status=error instanceof HttpError?error.status:error instanceof SyntaxError?400:503;
    res.status(status).json({error:error instanceof HttpError?error.message:'요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'});
  }
};}
module.exports={HttpError,settings,privacy,body,upstream,admin,handler};
