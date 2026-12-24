'use strict';
(()=>{
const el=i=>document.getElementById(i),b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
// 기억한 열쇠는 밖으로 꺼낼 수 없는 형태로 이 기기에만 저장
const store=(mode,fn)=>new Promise((ok,no)=>{const r=indexedDB.open('byt-lock',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>no(r.error);
  r.onsuccess=()=>{const t=r.result.transaction('k',mode),q=fn(t.objectStore('k'));t.oncomplete=()=>{r.result.close();ok(q.result)};t.onerror=t.onabort=()=>no(t.error)}});
const forget=()=>store('readwrite',s=>s.delete('key'));
window.LOCK={forget:async()=>{await forget();location.reload()}};
async function open_(box,key){
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(box.iv)},key,b64(box.data));
  window.DATA=JSON.parse(new TextDecoder().decode(raw));el('lock').remove();
  for(const f of['calc.js','xlsx.js','app.js'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=f;s.onload=ok;s.onerror=()=>no(Error(f));document.body.append(s)});
}
async function start(){
  if(!window.crypto||!crypto.subtle){el('lock').hidden=false;el('msg').textContent='이 브라우저에서는 열 수 없습니다. https 주소로 접속하세요.';return}
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  // 주소 뒤의 연결 열쇠를 이 기기에 저장하고 주소창에서는 지움 (#뒤는 서버로 보내지지 않음)
  const pick=s=>(/(?:#k=|^)([\w-]{22})(?![\w-])/.exec(String(s).trim())||[])[1];
  let link=pick(location.hash);if(link){history.replaceState(null,'',location.pathname+location.search);await store('readwrite',s=>s.put(link,'link')).catch(()=>{})}
  else link=await store('readonly',s=>s.get('link')).catch(()=>null);
  let box;try{const r=await fetch('data.enc.json');if(!r.ok)throw 0;box=await r.json()}catch(_){el('lock').hidden=false;el('msg').textContent='자료를 받지 못했습니다. 인터넷 연결을 확인하고 새로고침하세요.';return}
  try{const k=await store('readonly',s=>s.get('key'));if(k&&k.salt==box.salt){await open_(box,k.key);return}if(k)await forget()}catch(_){}
  if(!el('lock'))return;let bad=0;
  el('lock').hidden=false;el('lk').hidden=!!link;(link?el('pw'):el('link')).focus();
  el('lock').addEventListener('submit',async e=>{e.preventDefault();const b=el('go');if(b.disabled)return;const typed=!el('lk').hidden&&el('link').value,k=typed?pick(typed):link;if(!k){el('lk').hidden=false;el('msg').textContent='연결 주소를 먼저 넣으세요.';el('link').focus();return}b.disabled=true;el('msg').textContent='여는 중입니다';
    const keep=el('keep').checked;
    try{const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(el('pw').value.trim()+'|'+k),'PBKDF2',false,['deriveKey']);
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b64(box.salt),iterations:box.iter},m,{name:'AES-GCM',length:256},false,['decrypt']);
      await open_(box,key);if(k!=link)store('readwrite',s=>s.put(k,'link')).catch(()=>{});if(keep)store('readwrite',s=>s.put({salt:box.salt,key},'key')).catch(()=>{});
    }catch(x){if(!el('lock')){el('toast').textContent='화면을 불러오지 못했습니다. 새로고침하세요.';el('toast').className='on';return}
      b.disabled=false;el('msg').textContent='암호가 맞지 않습니다. 숫자가 맞다면 연결 주소를 다시 넣어 보세요.';if(++bad>1)el('lk').hidden=false;el('pw').select()}});
}
start();
})();
