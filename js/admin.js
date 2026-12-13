'use strict';
const $=id=>document.getElementById(id);
let token=null,page=0,hasMore=false,loading=false,expiry;
const message=text=>{$('admin-message').textContent=text;};
function logout(){token=null;clearTimeout(expiry);$('applications').replaceChildren();$('dashboard').hidden=true;$('login-panel').hidden=false;$('login-form').reset();message('로그아웃되었습니다.');}
async function api(path,options={}){
  const response=await fetch(path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})}});
  const result=await response.json();
  if(!response.ok){if(response.status===401&&token)logout();throw new Error(result.error||'요청에 실패했습니다.');}
  return result;
}
function cell(row,value){const td=document.createElement('td');td.textContent=value;row.append(td);return td;}
async function load(){
  if(loading||!token)return;
  loading=true;$('reload').disabled=true;$('previous').disabled=true;$('next').disabled=true;
  message('신청 목록을 불러오고 있습니다.');
  try{
    const result=await api(`/api/applications?page=${page}`);
    if(!token)return;
    hasMore=result.hasMore;$('applications').replaceChildren();
    for(const item of result.items){
      const row=document.createElement('tr');
      cell(row,new Date(item.created_at).toLocaleString('ko-KR'));cell(row,item.name);cell(row,item.phone);cell(row,item.email);
      const select=document.createElement('select');select.setAttribute('aria-label',`${item.name} 신청 처리 상태`);
      for(const [value,label] of [['new','신규'],['contacted','연락 완료'],['approved','승인']]){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}select.value=item.status;
      select.addEventListener('change',async()=>{
        select.disabled=true;
        try{await api('/api/applications',{method:'PATCH',body:JSON.stringify({id:item.id,status:select.value})});item.status=select.value;message('처리 상태를 저장했습니다.');}
        catch(error){select.value=item.status;message(error.message);}finally{select.disabled=false;}
      });
      cell(row,'').append(select);
      const remove=document.createElement('button');remove.type='button';remove.className='danger';remove.textContent='삭제';remove.setAttribute('aria-label',`${item.name} 신청 삭제`);
      remove.addEventListener('click',async()=>{
        if(!confirm(`${item.name}님의 신청 정보를 삭제할까요? 삭제 후 복구할 수 없습니다.`))return;
        remove.disabled=true;
        try{await api('/api/applications',{method:'DELETE',body:JSON.stringify({id:item.id})});await load();}
        catch(error){message(error.message);}finally{remove.disabled=false;}
      });cell(row,'').append(remove);$('applications').append(row);
    }
    if(!result.items.length){const row=document.createElement('tr');const td=cell(row,'신청 내역이 없습니다.');td.colSpan=6;$('applications').append(row);}
    $('page-number').textContent=`${page+1} 페이지`;message('신청 목록을 불러왔습니다.');
  }catch(error){message(error.message);}finally{loading=false;$('reload').disabled=false;$('previous').disabled=page===0;$('next').disabled=!hasMore;}
}
$('login-form').addEventListener('submit',async event=>{
  event.preventDefault();const button=event.target.querySelector('button');button.disabled=true;message('로그인 중입니다.');
  try{
    const result=await api('/api/login',{method:'POST',body:JSON.stringify({email:$('admin-email').value.trim(),password:$('admin-password').value})});
    token=result.access_token;$('admin-password').value='';page=0;
    expiry=setTimeout(()=>{logout();message('로그인 시간이 만료되었습니다. 다시 로그인해 주세요.');},Math.min(result.expires_in*1000,2147483647));
    $('login-panel').hidden=true;$('dashboard').hidden=false;await load();
  }catch(error){message(error.message);}finally{button.disabled=false;}
});
$('reload').addEventListener('click',load);$('logout').addEventListener('click',logout);
$('previous').addEventListener('click',()=>{if(!loading&&page>0){page--;load();}});
$('next').addEventListener('click',()=>{if(!loading&&hasMore){page++;load();}});
