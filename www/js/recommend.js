// 장국추천과 성적표. 엮는 규칙은 match.js에 있다

// 사람이 다치거나 죽은 일은 농담거리로 엮지 않는다. trends.py가 거르는 것과 별개로, 직접 입력한 말도 확인한다
const SENSITIVE_WORDS =
  /사망|숨지|숨져|참사|사고|살인|살해|화재|지진|추락|침몰|실종|자살|성범죄|폭행|전쟁|테러|붕괴|희생|유족|마약|학대/;

/** 왜 엮였는지는 일부러 보여 주지 않는다. 이유를 설명하면 웃기지 않다. */
function createRecommendCard(caption, stock) {
  const box = createEl('div', 'issue'),
    stockLine = createEl('div', 'link');
  box.append(createEl('p', 'soft', caption));
  stockLine.textContent = stock;
  box.append(stockLine, createEl('p', 'soft', '신뢰도 0%'));
  return box;
}

$('match-form').onsubmit = event => {
  event.preventDefault();
  const word = $('match-word').value.trim();
  $('match-result').replaceChildren(
    SENSITIVE_WORDS.test(word)
      ? createEl('p', '', '이건 웃을 일이 아니라서 엮지 않습니다. 다른 이슈를 넣어주세요.')
      : createRecommendCard(word, Gaemi.run(word, STOCK_NAMES, { best: true })?.s ?? '없음'),
  );
};

/** 아침에 발행한 추천을 보인다. 오늘 것이 아직 없으면 지난 것임을 알린다. */
async function loadIssues() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  try {
    const response = await fetchFile('issues.json');
    if (!response.ok) throw new Error('응답 ' + response.status);
    const data = await response.json(),
      [, month, day] = data.date.split('-').map(Number),
      isOld = data.date !== today;
    $('issues-title').textContent = isOld ? '지난 장국추천' : '오늘의 장국추천';
    $('issues-note').textContent =
      `${month}월 ${day}일 ${data.at} 수집` + (isOld ? '. 오늘 것은 아직 없습니다.' : '');
    $('issue-list').replaceChildren(
      ...data.items.map(item =>
        createRecommendCard(`${item.word} · 검색량 ${formatNumber(item.traffic)}+`, item.stock),
      ),
    );
    if (!data.items.length) $('issues-note').textContent += ' · 엮을 만한 이슈가 없었습니다.';
  } catch {
    $('issues-note').textContent = '이슈를 불러오지 못했어요. 잠시 뒤 다시 들어와 주세요.';
  }
}
loadIssues();

function scoreText(history) {
  const graded = history.filter(item => Number.isFinite(item.ret)),
    ups = graded.filter(item => item.ret > 0).length;
  return !history.length
    ? '아직 쌓인 장국추천이 없습니다.'
    : '추천 전 마지막 종가와 일주일 뒤 종가를 비교합니다. ' +
        (graded.length ? `${graded.length}번 중 ${ups}번 올랐습니다.` : '첫 채점을 기다리는 중이에요.');
}

/** 지난 추천과 일주일 뒤 등락률. 최근 것이 위로 온다. */
async function loadScore() {
  try {
    const response = await fetchFile('history.json');
    if (!response.ok) throw new Error('응답 ' + response.status);
    const history = await response.json();
    $('score-note').textContent = scoreText(history);
    $('score-list').replaceChildren(
      ...history
        .slice()
        .reverse()
        .map(item => {
          const row = createEl('div', 'row'),
            info = createEl('div'),
            isGraded = Number.isFinite(item.ret);
          info.append(
            createEl('div', '', item.stock),
            createEl('div', 'soft', `${item.word} · ${item.date.slice(5).replace('-', '월 ')}일`),
          );
          row.append(
            info,
            createEl(
              'div',
              'num ' + (isGraded ? (item.ret > 0 ? 'upT' : 'downT') : 'soft'),
              isGraded ? (item.ret > 0 ? '+' : '') + item.ret + '%' : item.skip ? '채점 불가' : '채점 대기',
            ),
          );
          return row;
        }),
    );
  } catch {
    $('score-note').textContent = '성적표를 불러오지 못했어요. 잠시 뒤 다시 들어와 주세요.';
  }
}
loadScore();
