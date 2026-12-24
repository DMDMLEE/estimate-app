'use strict';
const D=DATA,C=CALC.build(D),KEY='byt-estimates',$=s=>document.querySelector(s);
const f=n=>Math.round(n).toLocaleString('ko-KR'),qf=n=>(+n).toLocaleString('ko-KR',{maximumFractionDigits:2}),pc=n=>(n*100).toFixed(1)+'%';
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pv=x=>+(x*100).toFixed(4);
let db={cur:null,list:[]},saveErr=false;
try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&Array.isArray(x.list))db=x}catch(e){}
// 예전 저장분에 빠진 항목을 채우고 모양이 이상한 값은 버림
let fixedLabor=0;
function norm(e){const b=C.blank(),o={...b};for(const k in b){const v=e&&e[k];if(v==null)continue;if(Array.isArray(b[k]))o[k]=Array.isArray(v)?v:b[k];else if(typeof b[k]=='object')o[k]=typeof v=='object'?{...b[k],...v}:b[k];else o[k]=String(v)}
  for(const k of['lab','mat','ind'])o.rate[k]=b.rate[k].map((x,i)=>{const v=(o.rate[k]||[])[i];return v!=null&&isFinite(v)?+v:x});
  // 예전에 글자로 넣은 번호는 숫자만 남김
  const ym=o.info.date.slice(2,7).replace('-','');let m0;if(m0=/^第一營\s*(\d{4})-(\d{4})\s*號$/.exec(o.info.no.trim()))o.info.no=(m0[1]==ym?'':m0[1])+m0[2];
  if(m0=/^BYT 제\s*(\d{4}-\d{2})-(\d{3})호$/.exec(o.info.byt.trim()))o.info.byt=(m0[1]==o.info.date.slice(0,7)?'':m0[1].replace('-',''))+m0[2];
  o.custom=o.custom.filter(c=>c&&D.secs[c.s]).map((c,i)=>({...c,id:'c'+String(c.id).replace(/\W/g,'')+'_'+i}));o.total=+(e&&e.total)||0;
  // 노무비 0원으로 들어가던 예전 직접 추가 제품에 기준 노무비와 품명을 채움
  o.custom.forEach(c=>{const m=c.pd&&C.info(c);if(m&&!c.lv){c.lv=1;if(!+c.l&&m.l){c.l=m.l;fixedLabor++}if(m.n&&c.n==m.src)c.n=m.n}if(m&&m.n=='실내기(360)'&&c.n=='실내기(4-WAY)')c.n=m.n});return o}
db.list=db.list.map(norm);db.trash=(Array.isArray(db.trash)?db.trash:[]).map(norm);
if(!db.list.length){db.list=[C.blank()]}
let E=db.list.find(e=>e.id==db.cur)||db.list[0],R=null,tab=E.info.name?'items':'info',sec=0,all=false,pick=null,edit=null;
const save=()=>{db.cur=E.id;E.total=R?R.total:E.total;try{localStorage.setItem(KEY,JSON.stringify(db));saveErr=false}catch(e){saveErr=true}};
// 되돌리기: 견적마다 바뀌기 직전 상태를 최대 50개 기억. 한 칸에 이어서 입력한 것은 한 번으로 묶음
const hist={};let lastDel=null;
function track(g){const x=hist[E.id]??={u:[]},s=JSON.stringify({...E,total:0});if(x.s!=null&&s!=x.s&&!(g&&g==x.g)){lastDel=null;x.u.push(x.s);if(x.u.length>50)x.u.shift()}x.s=s;x.g=g}
const canUndo=()=>!!(lastDel||hist[E.id]?.u.length);
// 삭제한 현장은 최근 10개까지 보관
function delSite(id){const i=db.list.findIndex(e=>e.id==id),e=db.list[i];if(!e)return;db.list.splice(i,1);db.trash=[e,...db.trash].slice(0,10);lastDel=id;if(!db.list.length)db.list=[C.blank()];if(e==E)E=db.list[Math.min(i,db.list.length-1)];render();toast(`'${nm(e)}' 현장을 삭제했습니다. '되돌리기'를 누르면 복구됩니다`)}
function backSite(id){const e=db.trash.find(x=>x.id==id);if(!e)return;db.trash=db.trash.filter(x=>x!=e);if(lastDel==id)lastDel=null;db.list.unshift(e);E=e;render();toast(`'${nm(e)}' 현장을 복구했습니다`)}
// 완전 삭제: 보관함에서도 지움. id가 없으면 모두
let trOpen=false;
function purge(id){const L=db.trash.filter(e=>!id||e.id==id);if(!L.length||!confirm(`${id?`'${nm(L[0])}' 현장을`:`삭제한 현장 ${L.length}개를 모두`} 완전히 삭제할까요?\n\n다시 복구할 수 없습니다.`))return;db.trash=db.trash.filter(e=>!L.includes(e));L.forEach(e=>{delete hist[e.id];if(lastDel==e.id)lastDel=null});render();toast('완전히 삭제했습니다')}
const nm=e=>e.info.name||'이름 없는 견적';
// 숫자만 넣은 번호를 견적일의 연월에 맞춰 완성. 글자가 섞이면 넣은 그대로 씀
function nos(i){const [Y,M]=(i.date||C.blank().info.date).split('-'),g=s=>/^[\d\s-]+$/.test(s)?s.replace(/\D/g,''):'',a=g(i.no),b=g(i.byt);
  return{...i,no:!a?i.no:`第一營 ${a.length<5?Y.slice(2)+M+'-'+a.padStart(4,'0'):a.length==8?a.slice(0,4)+'-'+a.slice(4):i.no.trim()} 號`,byt:!b?i.byt:`BYT 제 ${b.length<5?`${Y}-${M}-${b.padStart(3,'0')}`:b.length==9?`${b.slice(0,4)}-${b.slice(4,6)}-${b.slice(6)}`:i.byt.trim()}호`}}
const noPv=k=>E.info[k]?'견적서 표시: '+h(nos(E.info)[k]):'숫자만 넣으면 견적일의 연월에 맞춰 완성됩니다';
function undo(){if(!canUndo())return;if(lastDel){backSite(lastDel);return}const x=hist[E.id],p=JSON.parse(x.s=x.u.pop());x.g=null;db.list[db.list.indexOf(E)]=p;E=p;render();toast('한 단계 되돌렸습니다')}
const filled=()=>R.lines.some(l=>l.q)||E.custom.length||['qty','len','mod'].some(k=>Object.keys(E[k]).length);
const toast=t=>{const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',2600)};
const short=s=>s.replace('E.H.P','EHP ').replace('팩케이지A/C','PAC ').replace(/제품대$/,' 제품대').replace(/\s+/g,' ').trim();
const TABS=[['info','현장 정보','현장'],['items','내역 작성','내역'],['rate','요율·실행금액','요율'],['doc','견적서 보기','견적서']];
const inp=(id,v,o={})=>`<input class="in ${o.w?'w':''}" id="${id}" ${o.t?`type="${o.t}"`:'inputmode="decimal"'} value="${h(v)}" ${o.ph?`placeholder="${h(o.ph)}"`:''} aria-label="${h(o.l||'')}" ${o.st||''}>`;
const line=(a,b,id)=>`<div class="row"><span>${a}</span><span ${id?`id="${id}"`:''}>${b}</span></div>`;

const sections=()=>{const g=['제품대','설치공사'];let o='';[[0,4],[4,15]].forEach(([a,b],k)=>{o+=`<h3>${g[k]}</h3>`;for(let i=a;i<b;i++){const s=R.secs[i];o+=`<button data-sec="${i}" class="${tab=='items'&&sec==i?'on':s.T?'':'z'}"><span>${h(short(s.name))}</span><span>${s.T?f(s.T):'없음'}</span></button>`}});
  return o+`<h3>마무리</h3><div class="tt"><span>간접비</span><span>${f(R.indSum)}</span></div><div class="tt"><b>합계</b><b>${f(R.total)}</b></div>`};
const side=()=>`<span class="s">견적금액 (VAT 별도)</span><div class="big">${f(R.total)}원</div>
<h3>금액 구성</h3>${line('재료비',f(R.M))}${line('노무비',f(R.L))}${line('경비',f(R.E))}${line('간접비',f(R.indSum))}
<h3>실행금액 <span class="s">사내용, 견적서에 안 나옴</span></h3>${line('제품',f(R.exec.prod))}${line('자재',f(R.exec.mat))}${line(`인건비 ${+E.exec.men||0}명 × ${+E.exec.days||0}일`,f(R.exec.labor))}${line('<b>실행 합계</b>',`<b>${f(R.exec.total)}</b>`)}
${line('실행률',R.total?`<b>${pc(R.rate)}</b>`:'-')}<div class="bar ${R.rate>E.exec.target?'bad':''}"><i style="width:${Math.min(100,R.rate*100)}%"></i></div>${R.total&&!R.exec.labor?'<p class="s" style="margin-top:6px;color:var(--warn)">인원과 일수를 넣어야 실행률이 맞습니다</p>':''}`;
const quick=()=>`<h3>빠른 요율 조정 (%)</h3>${line('제품 재료율',inp('q-mat',[0,1,2,3].every(i=>E.rate.mat[i]==E.rate.mat[0])?pv(E.rate.mat[0]):'',{l:'제품 재료율',ph:'공종별'}))}${line('노무율 ① 기본',inp('q-lab0',pv(E.rate.lab[0]),{l:'노무율 1'}))}${line('노무율 ② 통신·트레이',inp('q-lab1',pv(E.rate.lab[1]),{l:'노무율 2'}))}${line('노무율 ③ 덕트',inp('q-lab2',pv(E.rate.lab[2]),{l:'노무율 3'}))}${line('공과잡비',inp('q-ind',pv(E.rate.ind[D.ind.length-1]),{l:'공과잡비율'}))}`;

function vInfo(){const o=E.opt,ck=(k,t,s)=>`<label class="chk"><input type="checkbox" id="opt-${k}" ${o[k]?'checked':''}><span>${t}${s?` <span class="s">${s}</span>`:''}</span></label>`;
return`<div class="c"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">현장 목록 <span class="s">${db.list.length}개</span></h3><span class="bs"><button class="btn" data-a="new">새 현장</button><button class="btn" data-a="copy">지금 견적 복사</button></span></div>
<div class="sites">${db.list.map(e=>`<div class="site ${e==E?'on':''}"><button class="go" data-open="${h(e.id)}"><b>${h(nm(e))}</b><span class="s">${h(e.info.date)} · ${f(e==E?R.total:e.total)}원${e==E?' · 작성 중':''}</span></button><button class="btn d" data-del="${h(e.id)}" aria-label="${h(nm(e))} 삭제">삭제</button></div>`).join('')}</div>
${db.trash.length?`<details class="tr" ${trOpen?'open':''}><summary>삭제한 현장 ${db.trash.length}개 <span class="s">최근 10개까지 보관</span></summary>${db.trash.map(e=>`<div class="site"><span class="go"><b>${h(nm(e))}</b><span class="s">${h(e.info.date)} · ${f(e.total)}원</span></span><button class="btn" data-back2="${h(e.id)}">복구</button><button class="btn d" data-purge="${h(e.id)}">완전 삭제</button></div>`).join('')}<div class="r"><button class="btn d" data-purge="">모두 완전 삭제</button></div></details>`:''}</div>
<div class="grid"><div class="c"><h3>갑지에 들어가는 내용</h3>
<label class="f"><span>공사명</span>${inp('info-name',E.info.name,{w:1,t:'text',ph:'예: ○○빌딩 EHP 설치공사'})}</label><label class="f"><span>수신 (뒤에 貴中이 붙습니다)</span>${inp('info-to',E.info.to,{w:1,t:'text'})}</label><label class="f"><span>견적일</span>${inp('info-date',E.info.date,{w:1,t:'date'})}</label>
<label class="f"><span>문서번호</span>${inp('info-no',E.info.no,{w:1,ph:'예: 62'})}<span class="s" id="pv-no">${noPv('no')}</span></label><label class="f"><span>오른쪽 위 번호</span>${inp('info-byt',E.info.byt,{w:1,ph:'예: 15'})}<span class="s" id="pv-byt">${noPv('byt')}</span></label>
<label class="f"><span>특기사항 (한 줄에 하나, 번호는 자동)</span><textarea class="in w" id="info-notes">${h(E.info.notes)}</textarea></label></div>
<div><div class="c"><h3>자동 수량에 넣을 것</h3><p class="s" style="margin-bottom:6px">장비 대수와 배관 길이를 넣으면 부속 수량이 양식 산식대로 계산됩니다. 여기서 끈 품목은 자동으로 들어가지 않습니다.</p>
${ck('wired','유선 리모컨')}${ck('wireless','무선 리모컨')}${ck('central','중앙제어기·DMS·중앙제어공사')}${ck('coupling','통신·중앙제어 전선관 커프링')}${ck('weldless','무용접소켓 공사')}
<label class="f" style="margin-top:8px"><span>360 실내기 판넬</span><select class="in w" id="opt-panel360">${[['UD','사각'],['UN','원형'],['BD','사각 블랙'],['BN','원형 블랙']].map(([k,t])=>`<option value="${k}" ${o.panel360==k?'selected':''}>${t}</option>`).join('')}</select></label>
<label class="f" style="margin-top:8px"><span>냉매배관 지지</span><select class="in w" id="opt-support"><option value="both" ${o.support=='both'?'selected':''}>모두 넣기 (행거, 천정 지지대, SET)</option><option value="set" ${o.support=='set'?'selected':''}>천정 지지대 SET</option><option value="hanger" ${o.support=='hanger'?'selected':''}>일반행거 + 천정 지지대</option></select></label>
${line('배관 할증 (%)',inp('opt-pipeExtra',pv(o.pipeExtra),{l:'배관 할증'}))}${line('덕트 할증 (%)',inp('opt-ductExtra',pv(o.ductExtra),{l:'덕트 할증'}))}</div>
<div class="c"><h3>파일로 보관</h3><div class="row" style="flex-wrap:wrap;justify-content:flex-start"><button class="btn" data-a="export">파일로 저장</button><button class="btn" data-a="import">파일 불러오기</button></div>
<p class="s" style="margin-top:10px">견적은 이 기기의 브라우저에만 저장됩니다. PC와 휴대폰 사이에 옮기거나 백업할 때는 파일로 저장해서 불러오세요.</p><p class="s" style="margin-top:6px">단가: ${h(D.ver)} (${h(D.made)} 추출)</p>${window.LOCK?'<div style="margin-top:10px"><button class="btn" data-a="lock">이 기기 잠그기</button> <span class="s">기억한 암호를 지웁니다. 견적은 남습니다.</span></div>':''}</div></div></div>`}

const rowHtml=l=>`<div class="it ${l.q?'':'zero'}" data-row="${h(l.k)}"><span class="nm">${h(l.n)}</span><span class="sp">${h(l.p)}</span><span class="un">${h(l.u)}</span>
<span class="st"><button class="pm" data-pm="-1" aria-label="1 줄이기">−</button>${inp('n:'+l.k,l.q?+(+l.q).toFixed(2):'',{l:l.n+' '+l.p+' 수량',ph:'0'})}<button class="pm" data-pm="1" aria-label="1 늘리기">+</button></span>
<span class="u1 r" data-l="재료">${f(l.m)}</span><span class="am r" data-c="M">${f(l.M)}</span><span class="u1 r" data-l="${l.e?'경비':'노무'}">${f(l.e?l.e:l.l)}</span><span class="am r" data-c="L">${f(l.L+l.E)}</span><b class="tt r" data-c="T">${f(l.T)}</b>
<span class="ac r">${l.auto?(hasQ(l.k)?`<button class="tag m" data-back="${h(l.k)}" title="직접 고친 수량입니다. 누르면 자동 계산으로 돌아갑니다">자동으로</button>`:'<span class="tag" title="다른 품목 수량에서 자동 계산">자동</span>'):''}<button class="x" data-edit="${h(l.k)}" title="단가·품명 수정">${l.mod?'<b>수정됨</b>':'수정'}</button>${l.cus||l.q?`<button class="x" data-rm="${h(l.k)}" aria-label="${h(l.n+' '+l.p)} 빼기">빼기</button>`:''}</span></div>`;
const lenOpen={};
const hasQ=k=>E.qty[k]!=null&&E.qty[k]!=='';
const visible=()=>R.lines.filter(l=>l.s==sec&&(all||l.q||l.cus||(hasQ(l.k)&&!l.auto)));
function vItems(){const noLab=R.lines.filter(l=>{const m=l.cus&&l.s==sec&&l.q&&!l.l&&C.info(l);return m&&m.l==null}),s=R.secs[sec],L=visible(),ln=D.inputs.filter(x=>x.s==sec),cut=R.lines.filter(l=>l.s==sec&&l.auto&&hasQ(l.k)&&!l.q);
return`<div class="row"><div><h2>${h(short(s.name))}</h2><span class="s">노란 칸만 입력하면 금액은 자동으로 계산됩니다</span></div><span class="bs"><button class="btn" data-a="all">${all?'넣은 품목만 보기':'이 공종 전체 품목 펼치기'}</button><button class="btn d" data-a="clear" ${filled()?'':'disabled'}>전체 지우기</button></span></div>
<button class="find" data-a="pick">품목 검색해서 추가: 모델명, 품명, 규격 (예: 4WAY 145, 15.88, 보온재)</button>
${ln.length?`<details class="c" ${(lenOpen[E.id+sec]??=innerWidth>860||!ln.some(x=>+E.len[x.k]))?'open':''}><summary>길이 입력 (M) <span class="s">${sec==4?'구간을 (가스관/액관) 관경별로 넣으면 동관, 보온재, 부속, 추가냉매가 자동 계산됩니다':'길이를 넣으면 부속이 자동 계산됩니다'}</span></summary><div class="lens">${ln.map(x=>`<label><span>${h(x.n)}</span>${inp('len:'+x.k,E.len[x.k]??'',{l:x.n+' 길이',ph:'0'})}</label>`).join('')}</div></details>`:''}
${cut.length?`<p class="s" style="margin-bottom:8px">뺀 자동 품목 ${cut.length}개: ${cut.slice(0,4).map(l=>h(l.n.trim()+' '+l.p)).join(', ')}${cut.length>4?' 외':''} <button class="btn t" data-a="uncut">다시 넣기</button></p>`:''}
${sec==4?dSup():sec==secOf('무용접')?dWl():''}${C.parts(R,sec,E.opt).map(x=>`<div class="warn">${x.n==='FRONT판넬'?'판넬':'드레인펌프'} ${f(x.lack)}개가 모자랍니다. 맞는 모델을 확인해 추가하세요: ${x.items.map(l=>h(l.n+' '+l.p)).join(', ')}</div>`).join('')}${noLab.length?`<div class="warn">노무비 기준을 정할 수 없는 제품: ${noLab.map(l=>h(l.n+' '+l.p)).join(', ')}. '수정'에서 노무 단가를 넣어 주세요.</div>`:''}
${L.length?`<div class="list"><div class="it h"><span>품명</span><span>규격</span><span>단위</span><span class="r">수량</span><span class="r">재료 단가</span><span class="r">재료비</span><span class="r">노무·경비 단가</span><span class="r">노무·경비</span><span class="r">합계</span><span></span></div>${L.map(rowHtml).join('')}<div class="it ft"><span class="nm">소계</span><span></span><span></span><span></span><span></span><span class="r" id="fM">${f(s.M)}</span><span></span><span class="r" id="fL">${f(s.L+s.E)}</span><span class="tt r" id="fT">${f(s.T)}</span><span></span></div></div>`:`<div class="c">아직 넣은 품목이 없습니다. ${ln.length?'위에 길이를 넣거나 ':''}품목을 검색해서 추가하세요.</div>`}`}

function vRate(){const n=C.needLabor(E,true),bad=R.lines.filter(l=>l.q&&l.m>0&&!l.x),I=D.ind.length-1;
return`<div class="grid"><div class="c"><h3>견적과 실행 비교</h3><div id="cmp">${cmp()}</div></div><div class="c"><h3>실행 조건 <span class="s">사내용</span></h3>${line('투입 인원 (명)',inp('exec-men',E.exec.men,{l:'인원',ph:'0'}))}${line('작업 일수 (일)',inp('exec-days',E.exec.days,{l:'일수',ph:'0'}))}${line('일당 (원)',inp('exec-day',E.exec.day,{l:'일당',st:'style="width:110px"'}))}${line('제품 실행 할인율 (%)',inp('exec-dc',pv(E.exec.dc),{l:'할인율'}))}${line('목표 실행률 (%)',inp('exec-target',pv(E.exec.target),{l:'목표 실행률'}))}</div></div>
${bad.length?`<div class="warn">실행단가가 0원인 품목 ${bad.length}개: ${bad.slice(0,5).map(l=>h(l.n+' '+l.p)).join(', ')}. 내역에서 '수정'을 눌러 실행단가를 넣어야 실행금액이 맞습니다.</div>`:''}
<div class="c"><h3>목표 금액에 맞는 노무율</h3><div class="row"><span id="need">${need(n)}</span>${n&&R.exec.labor?`<button class="btn" data-a="need" data-r="${n.rate}">노무율 ①③에 적용</button>`:''}</div></div>
<div class="c q">${quick()}</div>
${vAna()}
<div class="c"><h3>공종별 요율과 금액</h3><div class="tw"><table class="t"><thead><tr><th>공종<th class="r">재료율 (%)<th>노무율<th class="r">재료비<th class="r">노무비<th class="r">경비<th class="r">견적 합계<th class="r">실행 합계<th class="r">견적 − 실행</tr></thead><tbody>${R.secs.map((s,i)=>`<tr><td>${i+1}. ${h(short(s.name))}<td class="r">${inp('mat-'+i,pv(E.rate.mat[i]),{l:s.name+' 재료율'})}<td>${'①②③'[D.secs[i].grp-1]}${[s.M,s.L,s.E,s.T,s.XT,s.T-s.XT].map((v,j)=>`<td class="r" id="s${i}_${j}">${f(v)}`).join('')}`).join('')}</tbody></table></div>
<div class="row" style="margin-top:10px;justify-content:flex-start"><span>로지텍 자재 배율</span>${inp('logitec',E.rate.logitec,{l:'로지텍 배율'})}</div><p class="s" style="margin-top:6px">분기관, 부대공사처럼 양식에서 요율이 고정된 품목은 재료율을 바꿔도 그대로입니다. 실행 합계는 인건비를 노무비 비율로 나눈 금액입니다.</p></div>
<div class="c"><h3>간접비</h3><div class="tw"><table class="t"><thead><tr><th>항목<th class="r">요율 (%)<th>기준<th class="r">금액</tr></thead><tbody>${R.ind.map((x,i)=>`<tr><td>${h(x.n)}<td class="r">${inp('ind-'+i,x.b=='month'?x.r||'':pv(x.r),{l:x.n,ph:'0'})}<td>${x.b=='month'?`개월 × ${f(x.unit)}원`:x.b=='direct'?'직접공사비':x.b=='labor'?'노무비':'건강보험료'}<td class="r" id="i${i}">${f(x.v)}`).join('')}</tbody></table></div><label class="chk"><input type="checkbox" id="opt-trunc" ${E.opt.trunc?'checked':''}>합계의 10만원 미만은 공과잡비에서 절사</label></div>`}
const vAna=()=>`<div class="c"><h3>실내기 1대당·동관 M당 설치비 <span class="s">사내용, 제품대와 장비사용료 제외</span></h3><div class="row" style="justify-content:flex-start;margin-bottom:10px"><span>실내기 수량 (대)</span>${inp('exec-units',E.exec.units||'',{l:'실내기 수량 직접 입력',ph:C.analyze(E,R).autoUnits})}<span class="s">비워 두면 자동으로 셉니다</span></div><div id="ana">${ana()}</div></div>`;
function ana(){const a=C.analyze(E,R),x=R.exec.labor>0,n1=v=>f(+(+v).toFixed(2)),w=v=>v==null?'-':f(v),
  r=(t,v,c)=>`<tr${c?' class="k"':''}><td>${t}${[v[0],v[1],v[0]==null?null:v[0]-v[1]].map((y,i)=>`<td class="r">${i&&!x?'-':w(y)}`).join('')}<td class="r">${x&&v[0]&&v[1]?pc(v[1]/v[0]):'-'}`,
  g=t=>`<tr class="gh"><td colspan="5">${t}`,q=(t,v,u)=>`<tr><td>${t}<td class="r">${n1(v)}${u}<td><td><td>`,
  tile=(t,v,s)=>`<div><span class="s">${t}</span><b>${v[0]==null?'-':f(v[0])+'원'}</b><span class="s">실행 ${x&&v[1]!=null?f(v[1])+'원':'-'} · ${s}</span></div>`;
  return`<div class="tiles">${tile('실내기 1대당',a.perUnit,`실내기 ${n1(a.units)}대`)}${tile('동관 M당',a.perM,`배관길이 ${n1(a.len)}m`)}</div>
${x?'':'<div class="warn">실행 조건에 인원과 일수를 넣으면 실행 금액도 나옵니다.</div>'}${a.unknown.length&&!+E.exec.units?`<div class="warn">실내기인지 알 수 없어 대수에서 뺀 제품: ${a.unknown.map(l=>`${h(l.n+' '+l.p)} ${n1(l.q)}대`).join(', ')}. 실내기라면 위 칸에 전체 대수를 직접 넣으세요.</div>`:''}
<div class="tw"><table class="t an"><thead><tr><th>구분<th class="r">견적<th class="r">실행<th class="r">견적 − 실행<th class="r">실행률</tr></thead><tbody>
${g('실내기·동관 기준')}${r('자재비 + 노무비',a.ml)}${r('+ 공과잡비',a.ov)}${a.exMl[0]||a.exMl[1]?r('− 전열교환기·EHP 덕트 자재비, 노무비',a.exMl)+r('− 전열교환기·EHP 덕트 공과잡비',a.exOv):''}${r('기준 금액',a.base)}${q('실내기 수량',a.units,'대')}${r('실내기 1대당',a.perUnit,1)}${q('동관 배관길이 (가스관+액관 ÷ 2)',a.len,'m')}${r('동관 M당',a.perM,1)}${r('참고: 냉매배관공사만 M당',a.perMPipe)}
${a.duct[0]?g('EHP 덕트')+r('덕트공사비',a.duct)+r('+ 공과잡비',a.ductOv)+q('덕트형 실내기',a.ductUnits,'대')+r('덕트형 실내기 1대당',a.perDuct,1):''}
${a.ervUnits||a.erv[0]||a.ervDuct[0]?g('전열교환기')+r('설치비',a.erv)+r('+ 설치비 공과잡비',a.ervOv)+r('덕트공사비',a.ervDuct)+r('+ 덕트 공과잡비',a.ervDuctOv)+q('전열교환기',a.ervUnits,'대')+r('전열교환기 1대당 설치비',a.perErv,1)+r('전열교환기 1대당 덕트 설치비',a.perErvDuct,1):''}</tbody></table></div>
<p class="s" style="margin-top:6px">양식 '금액정리' 시트와 같은 식입니다. 견적은 공과잡비를 포함하고, 실행은 자재비와 인건비만 들어갑니다.</p>`}
const cmp=()=>`${line('견적금액',`<b>${f(R.total)}</b>`)}${line('실행금액',f(R.exec.total))}${line('차액',f(R.total-R.exec.total))}${line('실행률',R.total?`<b>${pc(R.rate)}</b>`:'-')}${line(`목표 견적금액 (실행 ÷ ${pc(E.exec.target)}, 10만원 올림)`,f(R.target))}`;
const need=n=>!R.exec.labor?'인원과 일수를 먼저 넣으세요.':!n?'노무율로는 목표 금액에 맞출 수 없습니다. 재료율을 확인하세요.':n.rate==0?`노무율 ①③을 0%로 해도 ${f(n.total)}원으로 목표 ${f(n.target)}원 이상입니다.`:`노무율 ①③을 <b>${pc(n.rate)}</b>로 하면 견적금액이 ${f(n.total)}원이 됩니다. (목표 ${f(n.target)}원)`;

// 양식처럼 모두 넣어 둔 지지 방식·무용접소켓을 고르라는 안내
const secOf=t=>D.secs.findIndex(s=>s.name.includes(t));
const both=()=>{const q=t=>R.lines.some(l=>l.s==4&&l.q&&l.n.trim()==t);return q('천정 지지대 SET')&&(q('일반행거')||q('천정 지지대'))};
const dSup=()=>both()?`<div class="warn">행거·천정 지지대와 천정 지지대 SET가 함께 들어 있습니다. 쓰지 않는 쪽을 빼세요. <button class="btn t" data-sup="set">행거·천정 지지대 빼기</button> <button class="btn t" data-sup="hanger">SET 빼기</button></div>`:'';
const dWl=()=>{const s=R.secs[secOf('무용접')];return s.T&&E.opt.weldless?`<div class="warn">무용접소켓 설치공사 ${f(s.T)}원이 들어 있습니다. 쓰지 않으면 빼세요. <button class="btn t" data-a="noweld">이 공종 모두 빼기</button></div>`:''};
const dbl=()=>dSup()+dWl();
function vDoc(){const I=nos(E.info),L=R.lines.filter(l=>l.q),used=R.secs.map((s,i)=>i).filter(i=>L.some(l=>l.s==i)),d=E.info.date.split('-'),z=n=>n?f(n):'-',tr=(a,c='')=>`<tr class="${c}">${a.map((x,i)=>`<td class="${i==2?'ce':i>2&&i<12?'r':''}">${x}`).join('')}</tr>`,e=['','','','','','','','','','','','',''],mny=(o)=>['',z(o.M),'',z(o.L),'',z(o.E),'',z(o.T)];
const miss=[!E.info.name&&'공사명',!E.info.to&&'수신',!E.info.no&&'문서번호'].filter(Boolean);
return`<div class="np"><div class="row" style="margin-bottom:12px"><h2>견적서 보기</h2><span><button class="btn" data-a="print">PDF 인쇄</button> <button class="btn p" data-a="xlsx">엑셀 내려받기</button></span></div>${miss.length?`<div class="warn">비어 있는 항목: ${miss.join(', ')}</div>`:''}${dbl()}</div>
<div class="tw"><div class="paper"><h1>見積書</h1><div class="hd"><table><tr><td colspan="2">${h(E.info.to)} 貴中<tr><td>見 積 日 :<td class="r">${d.length==3?`${d[0]}년 ${+d[1]}월 ${+d[2]}일`:''}<tr><td>文書番號 :<td class="r">${h(I.no)}<tr><td>見積金額 :<td class="r">금${CALC.hangul(R.total)}원整<tr><td>(VAT별도)<td class="r"><b>₩${f(R.total)}</b><tr><td>工 事 名 :<td class="r"><b>${h(E.info.name)}</b></table>
<div class="co"><span class="lg" role="img" aria-label="BYT" style="background-image:url(${D.img.logo})"></span><img class="sl" src="${D.img.seal}" alt="직인">${I.byt?`N 0 : ${h(I.byt)}`:'&nbsp;'}<br>${D.company.map(h).join('<br>')}</div></div>
<table class="g"><tr><th>품 명<th>규 격<th>단위<th>수량<th>재료비<th>노무비<th>경 비<th>금 액<th>비고</tr>${[['[직접공사비]',R.M,R.L,R.E,R.dir],['[간접공사비]',0,0,R.indSum,R.indSum]].map(x=>`<tr><td>${x[0]}<td><td class="ce">식<td class="ce">1${x.slice(1).map(v=>`<td class="r">${z(v)}`).join('')}<td>`).join('')}${'<tr><td>&nbsp;<td><td><td><td><td><td><td><td>'.repeat(3)}<tr class="b"><td colspan="2" class="ce">총 공사비<td><td><td class="r">${z(R.M)}<td class="r">${z(R.L)}<td class="r">${z(R.E+R.indSum)}<td class="r">${z(R.total)}<td></table>
<div class="nt"><b>特 記 事 項</b>\n${E.info.notes.split('\n').filter(x=>x.trim()).map((x,i)=>`${i+1}) ${h(x.trim())}`).join('\n')}</div></div>
<div class="paper"><h1 style="font-size:20px;letter-spacing:14px;margin-bottom:10px">세부내역서</h1><table class="g dt"><thead><tr><td colspan="9">工 事 名 : ${h(E.info.name)}<td colspan="4" class="r">(단위:원, VAT별도)</tr><tr><th rowspan="2">품 명<th rowspan="2">규 격<th rowspan="2">단위<th rowspan="2">수량<th colspan="2">재료비<th colspan="2">노무비<th colspan="2">경 비<th colspan="2">금 액<th rowspan="2">비 고</tr><tr>${'<th>단가<th>금액'.repeat(4)}</tr></thead><tbody>
${tr(['[직접공사비]',...e.slice(1)],'b')}${used.map((i,k)=>tr([`${k+1}.${h(R.secs[i].name)}`,'','식',1,...mny(R.secs[i]),''])).join('')}${tr(['직접공사비 합계','','','',...mny({M:R.M,L:R.L,E:R.E,T:R.dir}),''],'b')}${tr(['[간접공사비]',...e.slice(1)],'b')}
${R.ind.map(x=>tr([h(x.n),x.b=='month'?'':pv(x.r)+'%',x.b=='month'?'월':'식',x.b=='month'?+x.r||'':1,...mny({M:0,L:0,E:x.v,T:x.v}),h(x.note)])).join('')}${tr(['간접비 합계','','','',...mny({M:0,L:0,E:R.indSum,T:R.indSum}),''],'b')}${tr(['합 계','','','',...mny({M:R.M,L:R.L,E:R.E+R.indSum,T:R.total}),''],'b')}
${used.map((i,k)=>tr(['&nbsp;',...e.slice(1)])+tr([`${k+1}.${h(R.secs[i].name)}`,...e.slice(1)],'b')+L.filter(l=>l.s==i).map(l=>tr([h(l.n),h(l.p),h(l.u),qf(l.q),z(l.m),z(l.M),z(l.l),z(l.L),z(l.e),z(l.E),f(l.m+l.l+l.e),z(l.T),h(l.note)])).join('')+tr(['소 계','','','',...mny(R.secs[i]),''],'b')).join('')}</tbody></table></div></div>`}

function render(){const a=document.activeElement,id=a&&a.id,sel=id&&a.closest&&a.closest('#app'),m=$('main'),st=m&&render.tab==tab+sec?m.scrollTop:0,ch=$('.chips'),cl=ch?ch.scrollLeft:0,nv=$('nav'),nt=nv?nv.scrollTop:0;
  R=C.calc(E);const old=E.ver!=D.ver;save();track(null);
  $('#app').className='app';$('#app').innerHTML=`<header><h1>견적 대시보드</h1><select id="proj" aria-label="견적 선택">${db.list.map(e=>`<option value="${h(e.id)}" ${e==E?'selected':''}>${h(e.info.name||'이름 없는 견적')}</option>`).join('')}</select><button class="btn hb" data-a="new">새 현장</button><button class="btn hb" id="undo" data-a="undo" title="마지막 변경 취소 (Ctrl+Z)" ${canUndo()?'':'disabled'}>되돌리기</button><div class="tabs">${TABS.map(t=>`<button data-tab="${t[0]}" class="${tab==t[0]?'on':''}">${t[1]}</button>`).join('')}</div><span class="s" id="saved">${saveErr?'저장 안 됨':'자동 저장됨'}</span><button class="btn hx" data-a="print">PDF 인쇄</button><button class="btn p hx" data-a="xlsx">엑셀 내려받기</button></header>
${tab=='items'?`<div class="chips">${D.secs.map((s,i)=>`<button data-sec="${i}" class="${sec==i?'on':''}">${h(short(s.name))}</button>`).join('')}</div>`:''}<nav>${sections()}</nav>
<main>${saveErr?'<div class="warn np">브라우저에 저장하지 못했습니다. 현장 정보에서 파일로 저장해 두세요.</div>':''}${old?`<div class="warn np">이 견적은 ${h(E.ver)} 단가로 작성했고 지금은 ${h(D.ver)} 단가로 계산됩니다. 금액이 달라졌을 수 있습니다. <button class="btn t" data-a="verok">확인했습니다</button></div>`:''}${{info:vInfo,items:vItems,rate:vRate,doc:vDoc}[tab]()}</main>
<aside><div id="side">${side()}</div>${tab=='rate'?'':quick()}</aside><div class="mtot row"><span>견적금액</span><b id="mt">${f(R.total)}원</b></div><div class="mtab">${TABS.map(t=>`<button data-tab="${t[0]}" class="${tab==t[0]?'on':''}">${t[2]}</button>`).join('')}</div>`;
  fit();$('main').scrollTop=st;$('nav').scrollTop=nt;render.tab=tab+sec;const c2=$('.chips');if(c2){c2.scrollLeft=cl;const on=c2.querySelector('.on');if(on&&(on.offsetLeft<c2.scrollLeft||on.offsetLeft+on.offsetWidth>c2.scrollLeft+c2.clientWidth))c2.scrollLeft=on.offsetLeft-20}
  if(sel){const n=document.getElementById(id);if(n){n.focus({preventScroll:true});if(n.select&&n.type!='date'&&n.tagName=='INPUT'&&n.classList.contains('in')&&!n.classList.contains('w'))n.select()}}}
const fit=()=>{const p=$('.paper');if(p){const w=$('main').clientWidth-40;p.parentNode.style.zoom=Math.max(innerWidth<861?.55:.5,Math.min(1,w/1000))}};addEventListener('resize',fit);
// 입력 중에는 칸을 그대로 두고 금액만 갱신
function patch(){R=C.calc(E);save();track(document.activeElement.id);$('#undo').disabled=!canUndo();if(tab=='info'){$('#pv-no').innerHTML=noPv('no');$('#pv-byt').innerHTML=noPv('byt')}$('#side').innerHTML=side();$('nav').innerHTML=sections();$('#mt').textContent=f(R.total)+'원';$('#saved').textContent=saveErr?'저장 안 됨':'자동 저장됨';
  if(tab=='items'){const m={};R.lines.forEach(l=>m[l.k]=l);document.querySelectorAll('[data-row]').forEach(e=>{const l=m[e.dataset.row];if(!l)return;e.querySelector('[data-c=M]').textContent=f(l.M);e.querySelector('[data-c=L]').textContent=f(l.L+l.E);e.querySelector('[data-c=T]').textContent=f(l.T);const i=e.querySelector('.in');if(i!=document.activeElement)i.value=l.q?+(+l.q).toFixed(2):''});const s=R.secs[sec];if($('#fT')){$('#fM').textContent=f(s.M);$('#fL').textContent=f(s.L+s.E);$('#fT').textContent=f(s.T)}}
  if(tab=='rate'){$('#cmp').innerHTML=cmp();$('#ana').innerHTML=ana();R.secs.forEach((s,i)=>[s.M,s.L,s.E,s.T,s.XT,s.T-s.XT].forEach((v,j)=>$(`#s${i}_${j}`).textContent=f(v)));R.ind.forEach((x,i)=>$('#i'+i).textContent=f(x.v))}}

const N=v=>{const x=parseFloat(String(v).replace(/[,\s%원]/g,''));return isFinite(x)&&x>=0?x:null};
function setQty(k,v){const c=E.custom.find(c=>c.id==k);if(c)c.q=v??0;else if(v==null)delete E.qty[k];else E.qty[k]=v}
function commit(t){const id=t.id,v=t.value,n=N(v);let m;
  if(m=/^info-(\w+)$/.exec(id))E.info[m[1]]=v;
  else if(m=/^opt-(\w+)$/.exec(id)){if(t.type=='checkbox')E.opt[m[1]]=t.checked;else if(m[1]=='support'||m[1]=='panel360')E.opt[m[1]]=v;else E.opt[m[1]]=(n||0)/100}
  else if(id.startsWith('n:'))setQty(id.slice(2),v.trim()===''?null:n??0);
  else if(id.startsWith('len:')){const k=id.slice(4);if(n)E.len[k]=n;else delete E.len[k]}
  else if(m=/^mat-(\d+)$/.exec(id)){if(n!=null)E.rate.mat[m[1]]=n/100}
  else if(m=/^ind-(\d+)$/.exec(id))E.rate.ind[m[1]]=D.ind[m[1]].b=='month'?n||0:(n||0)/100;
  else if(m=/^exec-(\w+)$/.exec(id))E.exec[m[1]]=/dc|target/.test(m[1])?Math.min(n||0,m[1]=='dc'?100:1000)/100:n??'';
  else if(id=='logitec'){if(n)E.rate.logitec=n}
  else if(id=='q-mat'){if(n!=null)for(let i=0;i<4;i++)E.rate.mat[i]=n/100}
  else if(m=/^q-lab(\d)$/.exec(id)){if(n!=null)E.rate.lab[m[1]]=n/100}
  else if(id=='q-ind'){if(n!=null)E.rate.ind[D.ind.length-1]=n/100}
  else return false;return true}
const app=$('#app');
app.addEventListener('input',e=>{if(e.target.type!='checkbox'&&e.target.tagName!='SELECT'&&commit(e.target))patch()});
app.addEventListener('change',e=>{const t=e.target;if(t.id=='proj'){E=db.list.find(x=>x.id==t.value);tab=E.info.name?tab:'info';all=false;render();return}
  if(commit(t)){if(!/^info-/.test(t.id)||t.id=='info-name')setTimeout(render,0)}});
app.addEventListener('toggle',e=>{if(e.target.classList.contains('tr')){if(e.target.isConnected)trOpen=e.target.open}else if(e.target.tagName=='DETAILS'&&e.target.isConnected)lenOpen[E.id+sec]=e.target.open},true);
app.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.classList.contains('in')&&e.target.tagName=='INPUT'){const l=[...document.querySelectorAll('main .in')],n=l[l.indexOf(e.target)+1];if(n&&e.target.closest('main')){e.preventDefault();n.focus();n.select&&n.type!='date'&&n.select()}else e.target.blur()}});
app.addEventListener('focusin',e=>{const t=e.target;if(t.classList.contains('in')&&!t.classList.contains('w')&&t.select)t.select()});
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){tab=d.tab;render()}else if(d.sec){tab='items';sec=+d.sec;all=false;render()}
  else if(d.pm){const k=b.closest('[data-row]').dataset.row,l=R.lines.find(l=>l.k==k);setQty(k,Math.max(0,+(+l.q+ +d.pm).toFixed(2)));render()}
  else if(d.open){E=db.list.find(x=>x.id==d.open);tab='items';all=false;render()}else if(d.del)delSite(d.del);else if(d.back2)backSite(d.back2);else if(d.purge!=null)purge(d.purge);
  else if(d.sup){E.opt.support=d.sup;render()}
  else if(d.back){delete E.qty[d.back];render()}
  else if(d.rm){const l=R.lines.find(l=>l.k==d.rm);if(l.cus)E.custom=E.custom.filter(c=>c.id!=d.rm);else if(l.auto)E.qty[d.rm]=0;else{delete E.qty[d.rm];delete E.mod[d.rm]}render()}
  else if(d.edit)openEdit(d.edit);else if(d.a)act(d.a,d)});
function dl(name,data,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4e3)}
const fname=()=>(E.info.name||'견적서').replace(/[\\/:*?"<>|]/g,' ').trim()+(E.info.date?`(${E.info.date.slice(2).replace(/-/g,'')})`:'');
function act(a,d){
  if(a=='all'){all=!all;render()}else if(a=='pick')openPick();
  else if(a=='uncut'){R.lines.forEach(l=>{if(l.s==sec&&l.auto&&!l.q)delete E.qty[l.k]});render()}
  else if(a=='need'){E.rate.lab[0]=E.rate.lab[2]=+d.r;render();toast('노무율을 적용했습니다')}
  else if(a=='lock')LOCK.forget();
  else if(a=='verok'){E.ver=D.ver;render()}
  else if(a=='undo')undo();
  else if(a=='clear'){if(!confirm(`'${E.info.name||'이름 없는 견적'}'에 넣은 품목을 모든 공종에서 지울까요?\n\n수량, 길이, 직접 추가한 품목, 고친 단가가 지워집니다. 현장 정보와 요율은 남습니다.`))return;Object.assign(E,{qty:{},len:{},mod:{},custom:[]});E.exec.units='';all=false;render();toast("모두 지웠습니다. '되돌리기'를 누르면 복구됩니다")}
  else if(a=='new'){const re=!E.info.name&&!filled();if(!re){E=C.blank();db.list.unshift(E)}tab='info';sec=0;all=false;render();$('#info-name').focus();toast(re?'지금 견적이 비어 있습니다. 공사명부터 넣으세요':'새 현장을 만들었습니다. 이전 현장은 위 목록에 있습니다')}
  else if(a=='copy'){const x=JSON.parse(JSON.stringify(E));x.id=C.blank().id;x.info.name+=' (복사)';db.list.unshift(x);E=x;render();toast('복사했습니다')}
  else if(a=='noweld'){E.opt.weldless=false;render();toast('무용접소켓 공사를 뺐습니다')}
  else if(a=='export'){dl(fname()+'.json',JSON.stringify({type:'byt-estimate',estimate:E}),'application/json');toast('견적 파일을 저장했습니다')}
  else if(a=='import')$('#file').click();
  else if(a=='xlsx'){if(!R.lines.some(l=>l.q)){toast('넣은 품목이 없습니다');return}try{dl(fname()+'.xlsx',XLSXOUT.make(D,{...E,info:nos(E.info)},R,CALC.hangul),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');toast('엑셀 파일을 만들었습니다')}catch(x){console.error(x);toast('엑셀 파일을 만들지 못했습니다: '+x.message)}}
  else if(a=='print'){tab='doc';render();const t=document.title;document.title=fname();setTimeout(()=>{window.print();document.title=t},150)}}
$('#file').addEventListener('change',async e=>{const x=e.target.files[0];e.target.value='';if(!x)return;try{const j=JSON.parse(await x.text());if(j.type!='byt-estimate'||!j.estimate)throw 0;const n=norm(j.estimate);n.id=C.blank().id;const miss=Object.keys(n.qty).filter(k=>!D.items.some(i=>i.k==k)&&n.qty[k]).length;db.list.unshift(n);E=n;render();toast(miss?`불러왔습니다. 지금 양식에 없는 품목 ${miss}개는 빠졌습니다`:'견적을 불러왔습니다')}catch(_){toast('이 대시보드에서 저장한 견적 파일이 아닙니다')}});

// 품목 추가
function openPick(){pick={q:'',scope:'sec',sel:{}};drawPick();const i=$('#pq');i&&i.focus()}
function found(){const w=pick.q.toLowerCase().replace(/[∮øφ]/g,'').split(/\s+/).filter(Boolean),hit=s=>{const t=s.toLowerCase().replace(/[-\s]/g,'');return w.every(x=>t.includes(x.replace(/-/g,'')))};
  if(pick.scope=='ss')return w.length?D.products.map((p,i)=>({k:'p'+i,n:p[0],p:(p[4]?p[4]+', ':'')+p[2].replace(/^\d+\.\s*/,''),m:p[1],l:p[5]||0,ss:1,no:p[5]==null})).filter(x=>hit(x.n+x.p)):[];
  return D.items.filter(i=>(pick.scope=='all'||i.s==sec)&&hit(i.n+i.p+short(D.secs[i.s].name)))}
function drawPick(){const n=Object.keys(pick.sel).length;$('#dlg').innerHTML=`<div class="dl" role="dialog" aria-label="품목 추가"><div class="tp"><div class="row"><b style="font-size:17px">품목 추가</b><button class="btn" data-d="close">닫기</button></div><input class="sr" id="pq" placeholder="모델명, 품명, 규격" value="${h(pick.q)}" autocomplete="off"><div class="cs">${[['sec',short(D.secs[sec].name)],['all','전체 공종'],['ss','양식에 없는 삼성 제품']].map(x=>`<button data-sc="${x[0]}" class="${pick.scope==x[0]?'on':''}">${h(x[1])}</button>`).join('')}<button data-d="own">직접 입력</button></div></div><div class="bd" id="pl"></div><div class="bt row"><span id="pn">${n}개 선택함</span><button class="btn p" data-d="add">내역에 넣기</button></div></div>`;listPick()}
function listPick(){const L=found();$('#pl').innerHTML=(pick.scope=='ss'?`<div class="warn">가이드 반출가(VAT 별도)만 들어 있습니다. '${h(short(D.secs[sec].name))}'에 들어가며, 노무비는 양식과 같은 적산 기준으로 자동으로 들어갑니다. 실내기 판넬과 드레인펌프도 맞는 모델로 자동으로 들어가고, 모자라면 내역 화면에 안내가 나옵니다. 끝이 T인 PAC는 설치비 포함 모델이라 노무비가 0원입니다.</div>`:'')+(L.length?L.slice(0,80).map(i=>{const s=pick.sel[i.k];return`<div class="pk ${s!=null?'on':''}" data-k="${h(i.k)}"><b>${h(i.n)} <span style="font-weight:400">${h(i.p)}</span></b><span>${inp('pk:'+i.k,s??'',{l:i.n+' '+i.p+' 수량',ph:'수량'})}</span><span class="s">재료 ${f(i.lg?i.m*E.rate.logitec:i.m)}원${i.l?`, 노무 ${f(i.l)}원`:''}${i.e?`, 경비 ${f(i.e)}원`:''}${pick.scope=='all'?`, ${h(short(D.secs[i.s].name))}`:''}</span><span class="s r">${i.f?'자동 수량 품목':i.no?'노무비 직접 입력':''}</span></div>`}).join('')+(L.length>80?`<p class="s">${L.length}개 중 80개만 보입니다. 검색어를 더 넣어 주세요.</p>`:''):`<p class="s">${pick.scope=='ss'&&!pick.q?'모델명을 검색하세요.':'찾는 품목이 없습니다. 전체 공종으로 바꾸거나 직접 입력하세요.'}</p>`)}
const FN={n:'품명',p:'규격',u:'단위',m:'재료 단가 (요율 적용 전)',l:'노무 단가 (요율 적용 전)',e:'경비 단가',x:'실행 단가',note:'비고'};
function openEdit(k){const l=k&&R.lines.find(l=>l.k==k),c=l&&l.cus?E.custom.find(c=>c.id==k):null,md=l&&E.mod[k]||{};edit={k,c,own:!k,it:l&&l.it};const v=l?{n:l.n,p:l.p,u:l.u,m:l.base,l:c?c.l:md.l??l.it.l,e:l.e,x:l.x,note:l.note}:{n:'',p:'',u:'EA',m:'',l:'',e:'',x:'',note:''};edit.v=v;
  $('#dlg').innerHTML=`<div class="dl sm" role="dialog" aria-label="품목 수정"><div class="tp row"><b style="font-size:17px">${k?'품목 수정':'직접 입력'}</b><button class="btn" data-d="close">닫기</button></div><div class="bd">${Object.keys(FN).map(x=>`<label class="f"><span>${FN[x]}</span>${inp('ed-'+x,v[x]??'',{w:1,t:/[mlex]/.test(x)&&x.length==1?'':'text'})}</label>`).join('')}${l&&l.it.pd?'<p class="s">실행 단가를 바꾸지 않으면 정가 × (1 − 할인율)로 계산됩니다.</p>':''}</div><div class="bt row">${k&&!c&&l.mod?'<button class="btn" data-d="reset">양식 단가로</button>':'<span></span>'}<button class="btn p" data-d="ok">${k?'저장':'내역에 넣기'}</button></div></div>`;$('#ed-'+(k?'m':'n')).focus()}
const D2=$('#dlg'),close=()=>{D2.innerHTML='';pick=edit=null};
D2.addEventListener('input',e=>{const t=e.target;if(t.id=='pq'){pick.q=t.value;listPick()}else if(t.id.startsWith('pk:')){const k=t.id.slice(3),n=N(t.value);if(n)pick.sel[k]=n;else delete pick.sel[k];t.closest('.pk').classList.toggle('on',!!n);$('#pn').textContent=Object.keys(pick.sel).length+'개 선택함'}});
D2.addEventListener('click',e=>{if(e.target==D2){if(!pick||!Object.keys(pick.sel).length)close();return}const b=e.target.closest('button');if(!b){const p=e.target.closest('.pk');if(p&&e.target.tagName!='INPUT')p.querySelector('input').focus();return}
  if(b.dataset.sc){pick.scope=b.dataset.sc;drawPick();$('#pq').focus();return}
  const a=b.dataset.d;if(a=='close')close();else if(a=='own')openEdit(null);
  else if(a=='add'){const K=Object.keys(pick.sel);if(!K.length){toast('수량을 넣은 품목이 없습니다');return}let last=sec;K.forEach(k=>{const it=D.items.find(i=>i.k==k);if(it){E.qty[k]=pick.sel[k];last=it.s}else{const p=D.products[+k.slice(1)],s={o:0,i:0,s:1,e:2,p:3}[p[3]]??sec;last=s;E.custom.push({id:'c'+Date.now().toString(36)+k,s,n:p[4]||p[2].replace(/^\d+\.\s*/,''),p:p[0],u:p[3]?'대':'EA',m:p[1],l:p[5]||0,lv:1,e:0,x:null,q:pick.sel[k],pd:s<4?1:0})}});if(!K.some(k=>{const i=D.items.find(i=>i.k==k);return(i?i.s:{o:0,i:0,s:1,e:2,p:3}[D.products[+k.slice(1)][3]]??sec)==sec}))sec=last;close();render();toast(`${K.length}개 품목을 넣었습니다`)}
  else if(a=='reset'){delete E.mod[edit.k];close();render()}
  else if(a=='ok'){const g=x=>$('#ed-'+x).value.trim(),num=x=>N(g(x));if(!g('n')){toast('품명을 넣으세요');return}
    if(edit.own)E.custom.push({id:'c'+Date.now().toString(36),s:sec,n:g('n'),p:g('p'),u:g('u'),m:num('m')||0,l:num('l')||0,e:num('e')||0,x:num('x')||0,note:g('note'),q:1,pd:0});
    else if(edit.c){for(const x of['n','p','u','note'])edit.c[x]=g(x);for(const x of['m','l','e'])edit.c[x]=num(x)||0;if(!(edit.c.pd&&num('x')===edit.v.x))edit.c.x=num('x')||0}
    else{const o={...E.mod[edit.k]};for(const x of Object.keys(FN)){const y=/^[mlex]$/.test(x)?num(x)??0:g(x);if(y!==edit.v[x])o[x]=y}if(Object.keys(o).length)E.mod[edit.k]=o}
    const own=edit.own;close();render();toast(own?'수량 1로 넣었습니다':'저장했습니다')}});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&D2.innerHTML)close();
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.code=='KeyZ'&&!D2.innerHTML&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){e.preventDefault();undo()}});
render();
if(fixedLabor)toast(`직접 추가한 제품 ${fixedLabor}개에 노무비를 채웠습니다`);
