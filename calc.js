// 금액 계산: '(실행기준)' 양식의 내역서·단가설명서·실행내역 수식을 그대로 옮긴 것
(function(root){
const p15=x=>+x.toPrecision(15);
const rnd=(x,n=0)=>{const f=10**n;return Math.sign(x)*Math.floor(p15(Math.abs(x)*f)+.5)/f};
const rup=(x,n=0)=>{const f=10**n;return Math.sign(x)*Math.ceil(p15(Math.abs(x)*f))/f};
const sum=(...a)=>a.reduce((x,y)=>x+y,0);
function build(D){
  const byRow={},fn={},cfn={};
  D.items.forEach(i=>byRow[i.r]=i);
  const mk=s=>new Function('d','c','i','sum','rnd','rup','return '+s);
  D.items.forEach(i=>{if(i.f)fn[i.r]=mk(i.f)});
  for(const a in D.cells)cfn[a]=mk(D.cells[a]);
  // 양식에 없는 삼성 제품: 모델명 → {구분, 품명, 노무비, 자동 수량에서 대신 세는 양식 행}
  const pm={};D.products.forEach(p=>pm[p[0]]={t:p[3],n:p[4],l:p[5],r:p[6],pn:p[7]||'',src:p[2].replace(/^\d+\.\s*/,'')});
  const info=c=>c&&c.s<4?pm[String(c.p).trim()]:null;
  const own={};D.items.forEach(i=>{if(i.pk)own[i.r]=1});
  // 판넬·드레인펌프: 직접 추가한 실내기마다 짝이 되는 모델 (360 판넬은 고른 모양·색)
  const pks=new Set(D.items.filter(i=>i.pk).map(i=>i.pk));
  const pnOf=(c,o)=>{const m=info(c),k=m&&m.pn?m.pn.replace(/^(PC[46]N)UD/,'$1'+(o.panel360||'UD')):'';return pks.has(k)?k:''};
  const fam=p=>/^PC1D/.test(p)?'':/^PC6|^PC4N[UB][DN]K/.test(p)?'6':/^PC4S/.test(p)?'S':(/^PC([124])/.exec(p)||[])[1]||'';
  const famS=(p,s)=>/^[MA]DP-/.test(p)?(s==0||s==1?'D'+s:''):s==0?fam(p):'',famK=k=>famS(k.split('|')[0],k.endsWith('|싱글')?1:0);
  // 직접 추가한 판넬(공기청정 등)·펌프가 있으면 같은 종류의 자동 판넬을 그만큼 줄임
  const panels=E=>{const need={};E.custom.forEach(c=>{const k=pnOf(c,E.opt);if(k)need[k]=(need[k]||0)+(+c.q||0)});
    const own=E.custom.map(c=>({p:String(c.p).trim(),f:famS(String(c.p).trim(),c.s),q:+c.q||0})).filter(c=>c.f);
    const cut=f=>own.forEach(o=>{for(const k in need)if(o.q>0&&famK(k)==o.f&&f(k.split('|')[0],o.p)){const n=Math.min(o.q,need[k]);need[k]-=n;o.q-=n}});
    cut((a,b)=>a==b);cut(()=>true);return need};
  // 선택 사항에 따라 자동 수량을 0으로 두는 품목
  const off=o=>{const z=new Set();D.items.forEach(i=>{const s=i.s+1,n=i.n;
    if(s==6&&!o.weldless)z.add(i.r);
    if(s==5&&o.support=='set'&&(n=='일반행거'||n=='천정 지지대'))z.add(i.r);
    if(s==5&&o.support=='hanger'&&n=='천정 지지대 SET')z.add(i.r);
    if((s==8||s==12)&&n=='전선관 커프링'&&!o.coupling)z.add(i.r);
    if(s<=4&&n=='유선리모콘'&&!o.wired)z.add(i.r);
    if(s<=4&&n=='무선리모콘'&&!o.wireless)z.add(i.r);
    if((s<=4&&(n=='중앙제어기'||n=='DMS')||s==12)&&!o.central)z.add(i.r);
  });return z};
  function quantities(E){
    const q={},cc={},z=off(E.opt),pan=panels(E),add={};let plain=0;
    E.custom.forEach(c=>{const m=info(c);if(m&&m.r)add[m.r]=(add[m.r]||0)+(+c.q||0)});
    const d1=r=>{const it=byRow[r];if(!it)return 0;if(r in q)return q[r];q[r]=0;
      const v=E.qty[it.k];
      return q[r]=(v!=null&&v!=='')?+v||0:(fn[r]&&!z.has(r))?ev1(r):0};
    const ev1=r=>{const p=plain;plain=own[r]||0;const v=ev(fn[r])+(pan[byRow[r].pk]||0);plain=p;return v},ex=r=>plain?0:add[r]||0;
    const d=(a,b)=>{if(b==null)return d1(a)+ex(a);let t=0;for(let r=a;r<=b;r++)t+=d1(r)+ex(r);return t};
    const c=(col,a,b)=>{let t=0;for(let r=a;r<=b;r++){const k=col+r;if(!(k in cc)){cc[k]=0;cc[k]=ev(cfn[k])}t+=cc[k]}return t};
    const inp={};D.inputs.forEach(x=>inp[x.a]=+E.len[x.k]||0);
    inp.AC3=+E.opt.pipeExtra||0;inp.AA182=+E.opt.ductExtra||0;
    const i=a=>inp[a]||0;
    const ev=f=>f(d,c,i,sum,rnd,rup);
    D.items.forEach(i=>d1(i.r));
    return {q,auto:r=>!!fn[r]&&!z.has(r)};
  }
  const mrate=(it,R)=>it.mr[0]=='공종'?R.mat[it.mr[1]]:it.mr[1];
  const lrate=(it,R)=>it.lr[0]=='그룹'?R.lab[D.secs[it.lr[1]].grp-1]:it.lr[0]=='노무'?R.lab[it.lr[1]-1]:it.lr[1];
  function lines(E,Q){
    const R=E.rate;let out=[];
    const one=(it,qty,mod,auto,cus)=>{
      const has=k=>mod&&mod[k]!=null&&mod[k]!=='';
      const base=has('m')?+mod.m:it.lg?rnd(it.m*R.logitec):it.m;
      const m=rnd(base*mrate(it,R)),l=rnd((has('l')?+mod.l:it.l)*lrate(it,R)),e=has('e')?+mod.e:it.e;
      const x=has('x')?+mod.x:it.pd?rnd((has('m')?+mod.m:it.m)*(1-E.exec.dc)):it.x;
      return{it,k:it.k,s:it.s,n:has('n')?mod.n:it.n,p:has('p')?mod.p:it.p,u:has('u')?mod.u:it.u,note:has('note')?mod.note:it.note,
        q:qty,m,l,e,M:qty*m,L:qty*l,E:qty*e,T:qty*m+qty*l+qty*e,x,X:rnd(qty*x),auto,cus,mod:!!mod&&Object.keys(mod).length>0,base}};
    D.items.forEach(it=>out.push(one(it,Q.q[it.r],E.mod[it.k],!!it.f&&Q.auto(it.r))));
    const cus=[];E.custom.forEach(c=>cus.push(one({k:c.id,s:c.s,n:c.n,p:c.p,u:c.u,note:c.note||'',m:+c.m||0,l:+c.l||0,e:+c.e||0,x:+c.x||0,pd:c.pd&&c.x==null,mr:c.pd?['공종',c.s]:['고정',1],lr:['그룹',c.s]},+c.q||0,null,false,true)));
    // 직접 추가한 품목은 같은 종류의 양식 품목 바로 뒤에 놓는다 (제품은 종류별 용량 순, 그 밖에는 같은 품명 뒤, 없으면 공종 끝)
    const at={},pre={},kind=new Map(),kd=l=>kind.get(l)||'',kw=l=>+(/^A[A-Z](\d{3})/.exec(l.p)||[0,0])[1];
    cus.forEach(l=>{const m=info(l)||{},same=n=>n?out.findLastIndex(x=>x.s==l.s&&x.n.trim()==n.trim()):-1;
      let i=m.r?out.findIndex(x=>x.s==l.s&&x.it&&x.it.r==m.r):-1;
      // 양식에 없는 종류(360 등)는 가까운 종류의 양식 품목이 모두 나온 뒤에 따로 묶음
      if(i>=0&&!out[i].it.n.startsWith(m.n)){const g=out[i].it.n;i=out.findLastIndex(x=>x.s==l.s&&x.it&&x.it.n==g);kind.set(l,m.n)}
      else if(i>=0&&kw(l)<kw(out[i])){(pre[i]=pre[i]||[]).push(l);return}
      if(i<0)i=same(l.n);if(i<0)i=same(m.n);if(i<0)i=out.findLastIndex(x=>x.s<=l.s);
      (at[i]=at[i]||[]).push(l)});
    const tail=(i,o=at)=>(o[i]||[]).sort((a,b)=>(kd(a)<kd(b)?-1:kd(a)>kd(b)?1:0)||kw(a)-kw(b));
    out=[...tail(-1),...out.flatMap((l,i)=>[...tail(i,pre),l,...tail(i)])];
    return out;
  }
  function calc(E,Q){
    Q=Q||quantities(E);
    const L=lines(E,Q),S=D.secs.map(s=>({name:s.name,M:0,L:0,E:0,T:0,X:0}));
    L.forEach(i=>{if(i.q){const s=S[i.s];s.M+=i.M;s.L+=i.L;s.E+=i.E;s.T+=i.T;s.X+=i.X}});
    const t=k=>S.reduce((a,s)=>a+s[k],0),M=t('M'),Lb=t('L'),Ex=t('E'),dir=M+Lb+Ex;
    const ind=[];let sm=0;
    D.ind.forEach((x,n)=>{const r=E.rate.ind[n];let v;
      if(x.b=='month')v=(+r||0)*x.unit;else v=rnd((x.b=='direct'?dir:x.b=='labor'?Lb:ind[x.of].v)*r);
      if(n==D.ind.length-1&&E.opt.trunc)v-=(dir+sm+v)%100000;
      ind.push({n:x.n,b:x.b,r,v,note:x.note,unit:x.unit});sm+=v});
    const total=dir+sm,labor=(+E.exec.men||0)*(+E.exec.days||0)*(+E.exec.day||0),mat=t('X'),xt=mat+labor;
    const px=L.reduce((a,i)=>a+(i.it.pd?i.X:0),0);
    S.forEach(s=>s.XT=s.X+(Lb?labor*s.L/Lb:0));
    const target=E.exec.target?Math.ceil(p15(rnd(xt/E.exec.target)/100000))*100000:0;
    return{Q,lines:L,secs:S,M,L:Lb,E:Ex,dir,ind,indSum:sm,total,exec:{prod:px,mat:mat-px,labor,total:xt},rate:total?xt/total:0,target};
  }
  // 실내기 1대당·동관 M당 분석: '금액정리' 시트 41~68행과 같은 식. 각 값은 [견적, 실행]
  function analyze(E,R){
    const S=R.secs,over=R.ind[R.ind.length-1],pr=+over.r||0,tp=l=>l.cus&&(info(l)||{}).t,qty=(re,t)=>R.lines.reduce((a,l)=>a+(l.q&&(tp(l)?(t||'').includes(tp(l)):re.test(l.n))?l.q:0),0);
    const ervL=R.L?R.exec.labor*S[2].L/R.L:0,div=(a,b)=>b?rnd(a/b):null;
    const o={ml:[R.M+R.L-S[0].M-S[1].M-S[2].M-S[3].M,R.exec.mat+R.exec.labor],ov:[over.v,0]};
    o.duct=[S[8].T,S[8].XT];o.ductOv=[rnd(S[8].T*pr),0];
    o.ervProd=[S[2].M,S[2].X];o.erv=[S[2].L+S[2].E+S[13].T,ervL+S[13].XT];o.ervOv=[rnd((S[2].T+S[13].T)*pr),0];
    o.ervDuct=[S[14].T,S[14].XT];o.ervDuctOv=[rnd(S[14].T*pr),0];
    o.exMl=[S[2].L+[13,14,8].reduce((a,i)=>a+S[i].M+S[i].L,0),ervL+S[13].XT+S[14].XT+S[8].XT];
    o.exOv=[o.ductOv[0]+o.ervOv[0]+o.ervDuctOv[0],0];
    o.base=[0,1].map(i=>o.ml[i]+o.ov[i]-o.exMl[i]-o.exOv[i]);
    o.autoUnits=qty(/^(실내기|.WAY |덕트냉난방$|PAC|RAC)/,'isp');o.units=+E.exec.units||o.autoUnits;
    o.pipe=qty(/^동관/);o.len=o.pipe/2;
    o.ductUnits=R.lines.reduce((a,l)=>a+(l.q&&/^(실내기\(.*덕트\)|덕트냉난방)$/.test(l.n)?l.q:0),0);o.ervUnits=qty(/^ERV$/,'e');
    const per=(a,b,n)=>[0,1].map(i=>div(a[i]+b[i],n)),z=[0,0];
    o.perUnit=per(o.base,z,o.units);o.perM=per(o.base,z,o.len);o.perMPipe=per([S[4].T,S[4].XT],z,o.len);
    o.perDuct=per(o.duct,o.ductOv,o.ductUnits);o.perErv=per(o.erv,o.ervOv,o.ervUnits);o.perErvDuct=per(o.ervDuct,o.ervDuctOv,o.ervUnits);
    // 품명으로 실내기인지 알 수 없는 제품(직접 넣은 싱글·일반AC·DVM HOME 등)
    o.unknown=R.lines.filter(l=>l.cus&&l.q&&l.s<4&&!tp(l)&&!((info(l)||{}).l===0)&&!/^(실내기|.WAY |덕트냉난방$|PAC|RAC|ERV$|실외기|부자재|유선리모콘|중앙제어기)/.test(l.n));
    return o;
  }
  // 목표 금액 이상이 되는 가장 낮은 노무율 ①(0.1% 단위)
  function needLabor(E,both){
    const Q=quantities(E),base=calc(E,Q);let lo=0,hi=5000;
    const at=n=>{const c={...E,rate:{...E.rate,lab:[n/1000,E.rate.lab[1],both?n/1000:E.rate.lab[2]]}};return calc(c,Q).total};
    if(at(hi)<base.target||!base.target)return null;
    if(at(0)>=base.target)return{rate:0,total:at(0),target:base.target};
    while(hi-lo>1){const m=(lo+hi)>>1;at(m)>=base.target?hi=m:lo=m}
    return{rate:hi/1000,total:at(hi),target:base.target};
  }
  const blank=()=>({id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ver:D.ver,
    info:{name:'',to:'',date:new Date(Date.now()+324e5).toISOString().slice(0,10),no:'',byt:'',notes:D.notes.join('\n')},
    opt:{weldless:true,support:'both',coupling:false,wired:true,wireless:false,panel360:'UD',central:true,trunc:true,pipeExtra:D.consts.AC3||0,ductExtra:D.consts.AA182||0},
    qty:{},len:{},mod:{},custom:[],
    rate:{lab:[1,1,1],mat:D.secs.map(s=>s.rate),logitec:D.lgrate,ind:D.ind.map(x=>x.b=='month'?0:x.rate)},
    exec:{men:'',days:'',day:D.exec.day,units:'',dc:D.exec.dc,target:D.exec.target}});
  // 판넬·드레인펌프가 모자랄 수 있는 직접 추가 실내기
  const parts=(R,s,o)=>[['FRONT판넬',/^실내기\((.-WAY|미니4WAY|360)\)/],['Drain Pump',/^(실내기\(.*덕트\)|덕트냉난방$)/]].map(([n,re])=>{
    const L=R.lines.filter(l=>l.s==s&&l.q),sum=f=>L.filter(f).reduce((a,l)=>a+l.q,0),items=L.filter(l=>l.cus&&re.test(l.n)&&!pnOf(l,o));
    return{n,items,lack:items.length?sum(l=>re.test(l.n))-sum(l=>l.n==n):0}}).filter(x=>x.lack>0);
  return{parts,info,pm,calc,analyze,quantities,needLabor,blank,byRow};
}
// 144400000 → 일억사천사백사십만
function hangul(n){n=Math.round(Math.abs(n));if(!n)return'영';const d='영일이삼사오육칠팔구',u=['','십','백','천'],b=['','만','억','조'];let o='';
  for(let i=0;n>0;i++,n=Math.floor(n/10000)){let p=n%10000,s='';for(let j=0;p>0;j++,p=Math.floor(p/10)){const k=p%10;if(k)s=d[k]+u[j]+s}if(s)o=s+b[i]+o}return o}
root.CALC={build,hangul,rnd};if(typeof module!=='undefined')module.exports=root.CALC;
})(typeof window!=='undefined'?window:globalThis);
