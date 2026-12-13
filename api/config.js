const {handler,settings,privacy,HttpError}=require('../lib/server');
module.exports=handler(async(req,res)=>{
  if(req.method!=='GET') throw new HttpError(405,'허용되지 않은 요청입니다.');
  settings(); const info=await privacy();
  res.json({ready:Boolean(info.operator&&info.retention),privacy:info});
});
