const {handler,body,upstream,admin,privacy,HttpError}=require('../lib/server');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
module.exports=handler(async(req,res)=>{
  if(req.method==='POST'){
    const input=body(req); const info=privacy();
    if(!info.operator||!info.retention) throw new HttpError(503,'신청 접수 준비 중입니다. WhatsApp으로 문의해 주세요.');
    if(input.website) throw new HttpError(400,'신청 내용을 확인해 주세요.');
    const name=typeof input.name==='string'?input.name.trim():'';
    const phone=typeof input.phone==='string'?input.phone.trim():'';
    const email=typeof input.email==='string'?input.email.trim():'';
    if(!name||name.length>80||phone.length>30||!/^\+?[\d ()-]{7,30}$/.test(phone)||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||input.consent!==true||!uuid.test(input.requestId||'')||input.privacyVersion!==info.version) throw new HttpError(400,'이름·연락처·이메일과 필수 동의를 확인해 주세요.');
    const result=await upstream('/rest/v1/membership_applications',{secret:true,method:'POST',prefer:'return=minimal',data:{id:input.requestId,name,phone,email,consent:true,privacy_version:info.version,privacy_operator:info.operator,privacy_retention:info.retention}});
    if(!result.ok&&result.data?.code!=='23505') throw new HttpError(503,'접수 결과를 확인하지 못했습니다. 입력 내용을 유지한 채 다시 시도해 주세요.');
    return res.status(201).json({ok:true});
  }
  if(!['GET','PATCH','DELETE'].includes(req.method)) throw new HttpError(405,'허용되지 않은 요청입니다.');
  const token=await admin(req);
  if(req.method==='GET'){
    const page=Math.max(0,Math.min(100000,Number.parseInt(req.query?.page||'0',10)||0));
    const result=await upstream(`/rest/v1/membership_applications?select=id,name,phone,email,status,created_at&order=created_at.desc,id.desc&limit=51&offset=${page*50}`,{token});
    if(!result.ok) throw new HttpError(503,'신청 목록을 불러오지 못했습니다.');
    return res.json({items:result.data.slice(0,50),hasMore:result.data.length>50});
  }
  const input=body(req);
  if(!uuid.test(input.id||'')) throw new HttpError(400,'신청 번호를 확인해 주세요.');
  if(req.method==='PATCH'&&!['new','contacted','approved'].includes(input.status)) throw new HttpError(400,'처리 상태를 확인해 주세요.');
  const result=await upstream(`/rest/v1/membership_applications?id=eq.${input.id}`,{token,method:req.method,prefer:'return=representation',data:req.method==='PATCH'?{status:input.status}:undefined});
  if(!result.ok) throw new HttpError(503,'변경을 저장하지 못했습니다.');
  if(!result.data?.length) throw new HttpError(404,'해당 신청이 없습니다.');
  res.json({ok:true});
});
