// 말장난 엔진: 화면과 수집 프로그램이 같이 씀. 첫 글자 맞추기는 일부러 없음.
(function(root){
const CHAINS=[
['경주마|승마|말띠|망아지|마라톤',['달리면 배고픔','말은 당근을 먹음','당근은 씨앗부터'],'아시아종묘'],
['경주마|마라톤|달리기|육상',['달리면 무릎이 아픔','파스를 붙임'],'신신제약'],
['슈퍼문|보름달|달|추석',['달에는 토끼가 삶','토끼는 방아를 찧음','떡 말고 빵이 나옴'],'삼립'],
['슈퍼문|보름달|문',['달은 영어로 Moon','그냥 문으로 읽음'],'문배철강'],
['영화|배우|시상|감독|극장',['영화엔 콜라','콜라 마시면 화장실','화장실엔 휴지'],'깨끗한나라'],
['영화|시상|레드카펫|드레스',['시상식엔 드레스','드레스엔 다이어트','다이어트엔 닭가슴살'],'마니커'],
['영화|시상|수상|상',['상을 받으면 욺','울면 짬뽕도 먹고 싶음'],'오뚜기'],
['게임|롤|페이커|우승|최우제|이적|프로게이머',['밤새 게임을 함','눈이 침침함','안약을 넣음'],'삼천당제약'],
['게임|롤|최우제|이적|선수|감독',['이적하면 이사함','이사하면 가구를 삼'],'한샘'],
['축구|앤틀러스|월드컵|골|손흥민',['골을 넣음','골은 뼈라는 뜻','뼈엔 칼슘'],'매일유업'],
['축구|야구|배구|농구|경기|결승',['경기 보면 치맥','치킨엔 무','무는 김치가 됨'],'풀무원'],
['야구|홈런|투수|타자',['방망이는 나무','나무는 종이가 됨'],'한솔제지'],
['비|장마|태풍|우산|호우',['비 오면 파전','파전엔 막걸리','막걸리 대신 맥주'],'하이트진로'],
['눈|한파|추위|폭설|겨울|첫눈',['추우면 붕어빵','붕어빵엔 밀가루'],'대한제분'],
['더위|폭염|여름|열대야',['더우면 아이스크림','먹다가 이가 시림','임플란트 고민'],'덴티움'],
['더위|폭염|여름',['더우면 메로나'],'빙그레'],
['아이돌|컴백|콘서트|가수|앨범|노래',['노래하면 목이 쉼','목엔 꿀물','꿀은 벌이 만듦','벌집은 육각형','육각형은 나사'],'태양금속공업'],
['콘서트|티켓|예매|매진',['티켓팅 실패','속이 쓰림','위장약'],'보령'],
['올트먼|AI|인공지능|챗|로봇',['AI가 일자리를 뺏음','집에서 라면 먹음'],'농심'],
['올트먼|샘',['샘은 물','물은 간장에도 들어감'],'샘표'],
['수능|시험|합격|공부|입시',['시험엔 엿','엿은 설탕'],'대한제당'],
['수능|시험|졸업|입학',['문제를 품','품은 안는 것','안는 건 침대'],'에이스침대'],
['커피|카페|디저트|초콜릿|빵|쿠키',['단 걸 먹음','양치함','치약'],'LG생활건강'],
['고양이|강아지|판다|동물|푸바오',['동물은 털이 빠짐','옷에 붙음','세탁기 돌림'],'위닉스'],
['결혼|열애|연애|커플|소개팅',['연애하면 커피숍','헤어지면 소주'],'무학'],
['드라마|넷플릭스|예능|방송|시즌',['정주행하면 누움','누우면 침대'],'에이스침대'],
['여행|공항|연휴|휴가|항공',['여행 가면 짐','짐은 상자'],'태림포장'],
['김장|배추|김치',['김장하면 허리 나감','엄마가 파스 붙여줌'],'신신제약'],
['김장|배추|김치|수육',['김장엔 수육','수육엔 새우젓','새우는 바다'],'동원산업'],
['반도체|메모리|칩|엔비디아|HBM',['메모리는 기억','나이 들면 깜빡함','은행잎 영양제'],'유유제약'],
['반도체|엔비디아|젠슨',['젠슨 황은 가죽 재킷','가죽은 소','소는 우유'],'매일유업'],
['블랙프라이데이|세일|할인|쿠폰|직구',['다 삼','카드값 나옴','한 달 동안 라면'],'삼양식품'],
['선거|대통령|국회|정치|탄핵|장관|의원',['뉴스 보다 혈압 오름','혈압약'],'종근당'],
['환율|달러|엔화|금리|연준|파월',['달러 오르면 해외여행 취소','방구석 여행','배달 치킨'],'교촌에프앤비'],
['지진|화재|사고|정전',['놀라서 청심환'],'광동제약'],
['다이어트|헬스|운동|마라톤',['운동 끝나고 보상','보상은 아이스크림'],'빙그레'],
['출시|신작|아이폰|갤럭시|공개',['새 폰 삼','케이스 삼','떨어뜨림','액정 깨짐','소주'],'하이트진로'],
['주식|코스피|환율|금값|비트코인',['물리면 아픔','아프면 반창고'],'유한양행'],
];
// 어떤 검색어든 붙는 나비효과. 앞에 검색어가 붙어서 "이세영 → 다들 검색함 → …" 로 읽힘
const UNI=[
[['다들 검색함','하루 종일 폰만 봄','거북목','파스 붙임'],'신신제약'],
[['단톡방 터짐','알림 999+','폰이 뜨거워짐','선풍기 켬'],'신일전자'],
[['기사 읽다 지하철 놓침','지각','점심은 반성의 의미로 컵라면'],'농심'],
[['밤새 기사 읽음','다크서클','컨실러 삼'],'코스맥스'],
[['친구랑 싸움','화해 치킨'],'교촌에프앤비'],
[['이름 외우다 머리 아픔','두통약'],'삼진제약'],
[['엄마한테 전화 옴','밥은 먹었니','즉석밥 데움'],'CJ제일제당'],
[['따라 하고 싶어짐','헬스 등록','사흘 만에 그만둠','닭가슴살만 남음'],'하림'],
[['짤 저장하다 용량 부족','앨범 정리','전 애인 사진 발견','소주'],'하이트진로'],
[['사인 받으려고 줄 섬','볼펜 빌림','안 돌려줌'],'모나미'],
[['너무 웃김','배꼽 빠짐','밴드 붙임'],'대웅제약'],
[['회의가 길어짐','배고픔','회사 앞 편의점 털림'],'BGF리테일'],
[['검색하다 광고 누름','충동구매','택배 상자 쌓임'],'아세아제지'],
[['잠 못 잠','새벽 3시 라면','다음 날 얼굴 부음','호박즙'],'풀무원'],
[['한숨 나옴','입 마름','물 대신 사이다'],'롯데웰푸드'],
[['떠들다 목 쉼','쌍화탕'],'광동제약'],
[['부장님은 모름','설명하다 퇴근 늦음','야식 떡볶이','위가 놀람'],'보령'],
[['뉴스 보며 과자 먹음','한 봉지 순삭','한 봉지 더'],'오리온'],
[['밤새 찾아봄','아침에 커피 두 잔','커피엔 우유'],'매일유업'],
[['감동받아 욺','휴지 한 통 다 씀'],'깨끗한나라'],
[['영상 보다 이불 속','이불 밖은 위험함','침대랑 한 몸'],'에이스침대'],
[['친구들 모임','2차 노래방','목 터짐','목캔디'],'롯데웰푸드'],
];
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const han=c=>/[가-힣]/.test(c),cho=c=>CHO[Math.floor((c.charCodeAt(0)-44032)/588)],jung=c=>JUNG[Math.floor((c.charCodeAt(0)-44032)%588/28)];
const only=s=>[...s].filter(han);
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1540483477);return (h^h>>>15)>>>0}
function pick(a,seed){return a.length?a.reduce((x,y)=>hash(seed+JSON.stringify(x))<hash(seed+JSON.stringify(y))?x:y):null}
function run(word,stocks,o={}){
 const seed=String(o.seed??Math.random()),no=new Set(o.no||[]),skip=new Set(o.skip||[]),raw=word.replace(/\s/g,''),t=only(word);
 const L=stocks.filter(s=>!no.has(s)&&!raw.toLowerCase().includes(s.toLowerCase())),has=new Set(L),R=[];
 const add=(how,list)=>{if(!skip.has(how)&&list.length)R.push([how,pick(list,seed+how)])};
 add('연상',CHAINS.filter(c=>has.has(c[2])&&new RegExp(c[0]).test(word)).map(c=>({s:c[2],k:'',why:[word,...c[1],c[2]].join(' → ')})));
 add('동명이인',L.flatMap(s=>{const k=word.split(/\s+/).find(x=>x.length>1&&s.includes(x));return k?[{s,k,why:`‘${k}’가 이름에 통째로 들어있음. 사실상 계열사`}]:[]}));
 if(t.length>1){
  const c=t.map(cho).join(''),v=t.map(jung).join(''),rv=[...t].reverse().join('');
  add('초성',L.filter(s=>only(s).length===t.length&&only(s).map(cho).join('')===c).map(s=>({s,k:'',why:`초성이 ${c}. 급하게 받아 적은 지라시 기준 동일 종목`})));
  if(t.length>2){
   add('운율',L.filter(s=>only(s).length===t.length&&only(s).map(jung).join('')===v).map(s=>({s,k:'',why:`모음이 ${[...v].join('·')}로 같음. 랩 배틀 수혜주`})));
   const tail=c.slice(-3);add('뒤초성',L.filter(s=>only(s).slice(-3).map(cho).join('')===tail&&only(s).length>3).map(s=>({s,k:'',why:`뒤 세 글자 초성이 ${tail}. 소주 세 병 이후로는 같은 회사`})));
  }
  add('거꾸로',L.filter(s=>{for(let i=0;i+1<rv.length;i++)if(s.includes(rv.slice(i,i+2)))return true}).map(s=>{let k='';for(let i=0;i+1<rv.length;i++)if(s.includes(rv.slice(i,i+2))){k=rv.slice(i,i+2);break}return{s,k,why:`거꾸로 읽으면 ‘${k}’. 내 계좌도 거꾸로 보면 수익`}}));
  const a=t[0],z=t[t.length-1];if(a!==z)add('납치',L.filter(s=>s.includes(a)&&s.includes(z)&&!s.includes(a+z)).map(s=>({s,k:'',why:`‘${a}’${(a.charCodeAt(0)-44032)%28?'과':'와'} ‘${z}’${(z.charCodeAt(0)-44032)%28?'을':'를'} 따로 납치해 갔음. 몸값 협상 테마`})));
 }
 add('나비효과',UNI.filter(c=>has.has(c[1])).map(c=>({s:c[1],k:'',why:[word.trim(),...c[0],c[1]].join(' → ')})));
 if(stocks.length){const sum=[...raw].reduce((x,c)=>x+c.codePointAt(0),0),n=sum%stocks.length;if(has.has(stocks[n]))add('점괘',[{s:stocks[n],k:'',why:`글자 코드를 다 더하면 ${sum.toLocaleString('ko-KR')}. 종목 수로 나눈 나머지 번째. 수학은 거짓말 안 함`}])}
 if(!R.length)return null;
 const by=h=>R.find(x=>x[0]===h),r10=hash(seed+raw+'고름')%10;
 if(by('연상')&&r10<9)return{how:'연상',...by('연상')[1]};
 if(by('나비효과')&&r10<8)return{how:'나비효과',...by('나비효과')[1]};
 const rare=R.filter(x=>x[0]!=='점괘'),pool=rare.length&&hash(seed+raw+'점')%5?rare:R;
 const [how,x]=pool[hash(seed+raw+'방식')%pool.length];return{how,...x};
}
const api={run,CHAINS,UNI};
if(typeof module!=='undefined'&&module.exports){module.exports=api;
 if(require.main===module){const q=JSON.parse(require('fs').readFileSync(0,'utf8')),S=JSON.parse(require('fs').readFileSync(__dirname+'/stocks.json','utf8'));
  if(q.check){console.log(JSON.stringify([...new Set([...CHAINS.map(c=>c[2]),...UNI.map(c=>c[1])])].filter(x=>!S.includes(x))));return}
  const used=[],how=[],out=[];for(const w of q.words){const m=run(w.w,S,{seed:q.date,no:[...w.related,...used],skip:how});if(!m)continue;used.push(m.s);if(!['연상','나비효과'].includes(m.how))how.push(m.how);out.push({word:w.w,traffic:w.n,stock:m.s,key:m.k,how:m.how,why:m.why});if(out.length===3)break}console.log(JSON.stringify(out))}
}else root.Gaemi=api;
})(typeof globalThis!=='undefined'?globalThis:this);
