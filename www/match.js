// 장국추천: 검색어와 아무 상관 없는 종목 + 근거 없는 이유. 화면과 수집 프로그램이 같이 씀
(function(root){
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const han=c=>/[가-힣]/.test(c),cho=c=>CHO[Math.floor((c.charCodeAt(0)-44032)/588)],jung=c=>JUNG[Math.floor((c.charCodeAt(0)-44032)%588/28)];
const only=s=>[...s].filter(han);
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1540483477);return (h^h>>>15)>>>0}
function pick(a,seed){return a.length?a.reduce((x,y)=>hash(seed+JSON.stringify(x))<hash(seed+JSON.stringify(y))?x:y):null}
// 근거 없음. 검색어와 종목은 아무 관계가 없어야 함. {w}=검색어, {s}=종목
const WHY=[
'이유는 없음','그냥 느낌이 옴','꿈에 나옴','할머니가 그러셨음','옆집 강아지가 이 종목에서 짖음',
'종목 이름이 맛있게 생김','{w} 검색하다가 손이 미끄러짐','눈 감고 찍음','다트 던졌는데 벽에 맞고 튕겨서 여기',
'{s}가 먼저 쳐다봄','오늘 운세에 동쪽이 좋다고 함. 동쪽에 뭐가 있는지는 모름','엘리베이터에서 들음',
'택시 기사님 픽','{w}랑 {s}, 둘 다 글자로 되어 있음','어제 먹은 짬뽕이 맛있었음','로또 번호 대신',
'{w} 다섯 번 외치고 종목표 짚음','고양이가 키보드 밟음','이름 부르면 대답할 것 같음','아무도 안 사길래',
'점심 메뉴 고르듯 고름','{s} 발음이 귀여움','지금 이 문장 쓰면서 정함','동전 던졌는데 옆으로 섬',
'{w}는 모르겠고 이거','차트를 거꾸로 들고 봄','반대로 하는 친구가 판다고 함','알림 끄다가 눌림',
'회사 화장실에서 영감 옴','아까 지나간 버스 색깔'];
function run(word,stocks,o={}){
 const seed=String(o.seed??Math.random()),no=new Set(o.no||[]),raw=word.replace(/\s/g,'');
 const L=stocks.filter(s=>!no.has(s)&&!raw.toLowerCase().includes(s.toLowerCase()));if(!L.length)return null;
 const s=L[hash(seed+raw+'종목')%L.length],w=word.trim(),y=WHY[hash(seed+raw+'이유')%WHY.length].replace(/\{w\}/g,w).replace(/\{s\}/g,s);
 return{how:'근거 없음',s,k:'',why:y};
}
const api={run};
if(typeof module!=='undefined'&&module.exports){module.exports=api;
 if(require.main===module){const q=JSON.parse(require('fs').readFileSync(0,'utf8')),S=JSON.parse(require('fs').readFileSync(__dirname+'/stocks.json','utf8'));
  if(q.check){console.log('[]');return}
  const used=[],how=[],out=[];for(const w of q.words){const m=run(w.w,S,{seed:q.date,no:[...w.related,...used],skip:how});if(!m)continue;used.push(m.s);out.push({word:w.w,traffic:w.n,stock:m.s,key:m.k,how:m.how,why:m.why});if(out.length===3)break}console.log(JSON.stringify(out))}
}else root.Gaemi=api;
})(typeof globalThis!=='undefined'?globalThis:this);
