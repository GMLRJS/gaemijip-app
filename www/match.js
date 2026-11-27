// 장국추천: 개미식 무논리. 뜻은 무시하고 글자 겉모양만 보고 확신함. 화면과 수집 프로그램이 같이 씀
(function(root){
// 개미식 무논리: 뜻은 무시하고 글자 겉모양만 보고 확신함. 예) 태풍 노루 → 노루페인트, 센코 → 코센, 샘 올트먼 → 샘○○, 아폴로 눈병 → 아폴로산업
const BAD=/눈병|사고|폭락|논란|사망|구속|화재|지진|태풍|폭설|한파|파산|하락|부상|이혼|열애설|해킹|리콜|품절|적자/;
const SAY={
 동명:['{k} 뉴스 떴다 = {s} 간다','{k:가} 1위인데 {s:를} 안 산다고?','{k} 하면 {s:지} 뭐','{k:는} 몰라도 {s:는} 앎. 그럼 된 거','이름 똑같으면 같은 편임','{k:가} 이렇게 뜨는데 {s} 주주들은 뭐하냐'],
 동명나쁨:['{w}? {s:는} 멀쩡함. 오히려 기회','남들 {w} 걱정할 때 {s} 줍줍','{k}에 일 났으면 {s}도 뭔가 일어남. 방향은 모름'],
 첫글자:['{k:로} 시작함. 이건 운명','{t}도 {k}, {s}도 {k}. 더 볼 것도 없음','{k} 자 들어가면 일단 삼','첫 글자 맞으면 반은 맞은 거'],
 거꾸로:['{w} 뒤집으면 {k}. 남들 볼 때 뒤집어 보는 게 고수','거꾸로 읽으니까 {k} 나옴. 소름','{w} 거꾸로 하면 {k}. 차트도 거꾸로 보면 우상향'],
 초성:['초성 {c}. 급하게 치면 똑같음','{w} 치려다 오타 나면 {s}. 오타도 실력','초성 같으면 형제임'],
 운율:['{w}, {s}. 소리 내서 읽어 보면 앎','라임 맞음. 랩하는 사람들이 사줄 듯'],
 끝:['끝이 비슷하면 끝까지 같이 감','뒤에 세 글자 초성이 {c}. 끝이 좋으면 다 좋음'],
 점괘:['{w} 글자 다 더해서 종목 수로 나눴더니 이거 나옴. 수학은 거짓말 안 함','{w} 다섯 번 외치고 종목표 짚었더니 {s}'],
};
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const han=c=>/[가-힣]/.test(c),cho=c=>CHO[Math.floor((c.charCodeAt(0)-44032)/588)],jung=c=>JUNG[Math.floor((c.charCodeAt(0)-44032)%588/28)];
const only=s=>[...s].filter(han);
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1540483477);return (h^h>>>15)>>>0}
const bat=t=>{const c=t.charCodeAt(t.length-1)-44032;return c>=0&&c<11172?c%28:/[LMN]$/i.test(t)?8:0};
const J={가:['이','가'],는:['은','는'],를:['을','를'],지:['이지','지'],로:['으로','로']};
const josa=(t,j)=>t+(j==='로'&&bat(t)===8?'로':J[j][bat(t)?0:1]);
function run(word,stocks,o={}){
 const seed=String(o.seed??Math.random()),no=new Set(o.no||[]),skip=new Set(o.skip||[]),w=word.trim(),raw=w.replace(/\s/g,''),t=only(w),toks=w.split(/\s+/).filter(Boolean);
 const L=stocks.filter(s=>!no.has(s)&&!raw.toLowerCase().includes(s.toLowerCase())),R=[];
 const fam=o.famous||new Set(),one=(a,tag)=>{const f=a.filter(x=>fam.has(x.s)),b=f.length?f:a;return b.length?b[hash(seed+raw+tag)%b.length]:null};
 const add=(how,list,wt)=>{const x=one(list,how);if(x&&!skip.has(how))R.push({how,wt,...x})};
 // 1) 동명: 검색어 속 두 글자 이상 덩어리가 종목 이름에 그대로 있음 (노루 → 노루페인트)
 const ok=p=>only(p).length>=2||/^[A-Za-z]{4,}$/.test(p)&&!/^(the|and|with|from|this|that|live)$/i.test(p),dongAll=[];
 for(const x of toks)for(let n=x.length;n>=2;n--)for(const [p,base] of n===x.length?[[x,12]]:[[x.slice(0,n),9],...(n>=3?[[x.slice(x.length-n),5]]:[])]){if(!ok(p))continue;
  for(const s of L)if(s.toLowerCase().includes(p.toLowerCase()))dongAll.push({s,k:p,sc:base+n+(s.toLowerCase().startsWith(p.toLowerCase())?2:0)+(o.famous&&o.famous.has(s)?3:0)})}
 const best=Math.max(0,...dongAll.map(x=>x.sc)),dong=dongAll.filter(x=>x.sc===best);
 add(BAD.test(w)?'동명나쁨':'동명',dong,40);
 // 2) 첫글자: 단어 첫 글자로 시작하는 종목 (샘 올트먼 → 샘○○)
 add('첫글자',toks.filter(x=>han([...x][0])).flatMap(x=>L.filter(s=>s.startsWith(x[0])).map(s=>({s,k:x[0],t:x}))),4);
 if(t.length>1){
  const rv=[...t].reverse().join(''),c=t.map(cho).join(''),v=t.map(jung).join('');
  const rev=[];for(let n=Math.min(4,rv.length);n>=2&&!rev.length;n--)for(let i=0;i+n<=rv.length;i++){const k=rv.slice(i,i+n);if(raw.includes(k))continue;L.forEach(s=>{if(s.includes(k))rev.push({s,k})})}
  add('거꾸로',rev,6);
  add('초성',L.filter(s=>only(s).length===t.length&&only(s).map(cho).join('')===c).map(s=>({s,k:'',c})),5);
  if(t.length>2){
   add('운율',L.filter(s=>only(s).length===t.length&&only(s).map(jung).join('')===v).map(s=>({s,k:''})),3);
   const tail=c.slice(-3);add('끝',L.filter(s=>only(s).length>3&&only(s).slice(-3).map(cho).join('')===tail).map(s=>({s,k:'',c:tail})),2);
  }
 }
 if(!R.length&&L.length){const sum=[...raw].reduce((x,ch)=>x+ch.codePointAt(0),0);R.push({how:'점괘',wt:1,s:L[sum%L.length],k:''})}
 if(!R.length)return null;
 const top=R.filter(x=>x.wt>=6);if(o.best&&top.length)R.splice(0,R.length,...top);
 let r=hash(seed+raw+'고름')%R.reduce((x,y)=>x+y.wt,0),m=R[0];for(const x of R){if(r<x.wt){m=x;break}r-=x.wt}
 const lines=SAY[m.how],k=m.k||'',y=lines[hash(seed+raw+'말')%lines.length]
  .replace(/\{([ksw]):(.)\}/g,(_,v,j)=>josa(v==='k'?k:v==='s'?m.s:w,j))
  .replace(/\{w\}/g,w).replace(/\{s\}/g,m.s).replace(/\{k\}/g,k).replace(/\{c\}/g,m.c||'').replace(/\{t\}/g,m.t||w);
const POW={동명:0,동명나쁨:0,거꾸로:6,초성:3,첫글자:2,운율:2,끝:1,점괘:0};
 return{how:m.how==='동명나쁨'?'동명':m.how,s:m.s,k,why:y,pow:(m.sc??POW[m.how]+(fam.has(m.s)?3:0))};
}
const api={run};
if(typeof module!=='undefined'&&module.exports){module.exports=api;
 if(require.main===module){const q=JSON.parse(require('fs').readFileSync(0,'utf8')),S=JSON.parse(require('fs').readFileSync(__dirname+'/stocks.json','utf8'));
  if(q.check){console.log('[]');return}
  let F=new Set();try{F=new Set(JSON.parse(require('fs').readFileSync(__dirname+'/famous.json','utf8')))}catch(e){}
  const rel=new Set(q.words.flatMap(w=>w.related)),c=q.words.map(w=>{const m=run(w.w,S,{seed:q.date,no:w.related,famous:F,best:true});return m&&{word:w.w,traffic:w.n,stock:m.s,key:m.k,how:m.how,why:m.why,pow:m.pow}}).filter(Boolean).sort((a,b)=>b.pow-a.pow||b.traffic-a.traffic);
  const out=[];for(const x of c){if(out.length===3||(out.length&&x.pow<5))break;if(out.some(y=>y.stock===x.stock))continue;out.push(x)}out.forEach(x=>delete x.pow);console.log(JSON.stringify(out))}
}else root.Gaemi=api;
})(typeof globalThis!=='undefined'?globalThis:this);
