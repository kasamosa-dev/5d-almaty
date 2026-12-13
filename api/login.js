const {handler,body,upstream,HttpError}=require('../lib/server');
module.exports=handler(async(req,res)=>{
  if(req.method!=='POST') throw new HttpError(405,'허용되지 않은 요청입니다.');
  const {email,password}=body(req);
  if(typeof email!=='string'||email.length>254||typeof password!=='string'||password.length>256) throw new HttpError(400,'이메일과 비밀번호를 확인해 주세요.');
  const result=await upstream('/auth/v1/token?grant_type=password',{method:'POST',data:{email,password}});
  if(!result.ok) throw new HttpError(401,'로그인 정보를 확인해 주세요.');
  if(result.data.user?.app_metadata?.role!=='membership_admin') throw new HttpError(403,'관리자 권한이 없습니다.');
  res.json({access_token:result.data.access_token,expires_in:result.data.expires_in});
});
