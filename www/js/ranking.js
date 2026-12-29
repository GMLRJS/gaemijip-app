// 랭킹 화면

// ?demo 화면에서만 쓰는 예시 개미 [별명, 손익]
const DEMO_ANTS = [
    ['상추개미', -95000],
    ['곰팡이핀계좌', -280000],
    ['카드값걱정', -350000],
    ['라면만먹음', -940000],
    ['물속에서숨참기', -1150000],
    ['튜브필수', -1380000],
    ['바다갔다옴', -1750000],
    ['화석감정사', -2350000],
    ['공룡친구', -2990000],
    ['삽질전문', -6200000],
    ['용암라떼', -14500000],
    ['화상주의', -22000000],
    ['퇴직금순삭', -47000000],
    ['불타는계좌', -88000000],
    ['재가된개미', -103000000],
    ['본전만줘', -70000],
    ['입문개미', -150000],
    ['야수의심장', -310000],
    ['월급루팡', -410000],
    ['점심굶음', -590000],
    ['존버중', -760000],
    ['곡소리', -690000],
    ['물타다익사', -1840000],
    ['국장지킴이', -4200000],
    ['손절못함', -4090000],
    ['상투잡이', -9900000],
    ['신용풀매수', -9840000],
    ['한강뷰희망', -31500000],
    ['전재산개미', -104000000],
  ],
  DEMO_ESCAPED = ['개미7', '탈출은지능순', '익절요정'];

/** 많이 잃은 순서로 그린다. 맨 위가 여왕개미 */
function drawRanking() {
  const profit = calcProfit(),
    isJoined = state.join && hasRecord();
  // rank는 서버에 붙어 있으면 등수, 예시 화면이면 손익이다. 둘 다 작을수록 많이 잃은 쪽이라 그대로 정렬한다
  let ants = visibleAnts().map(ant => ({ nick: ant.id, rank: ant.rank, floor: ant.floor }));
  if (isJoined && profit < 0 && myRankValue(profit) !== null)
    ants.push({
      nick: state.nick || DEFAULT_NICK,
      rank: myRankValue(profit),
      floor: API_URL ? remote.my.f : floorOf(profit),
      me: 1,
    });
  ants.sort((ant, other) => ant.rank - other.rank);
  $('join-button').textContent = state.join ? '랭킹에서 빠지기' : '랭킹에 참여하기';
  $('join-button').hidden = !hasRecord();
  const myIndex = ants.findIndex(ant => ant.me);
  $('my-rank').textContent = !hasRecord()
    ? '물린 종목이 없어서 순위도 없습니다.'
    : !state.join
      ? '아직 아무도 당신이 물린 걸 모릅니다.'
      : profit > 0
        ? '지상으로 탈출했습니다.'
        : profit === 0
          ? '본전이라 땅 위에 서 있습니다.'
          : `많이 잃은 순서로 ${myIndex < 0 ? '…' : API_URL ? ants[myIndex].rank : myIndex + 1}등입니다.`;
  const escaped = [...escapedNicks()];
  if (isJoined && profit > 0) escaped.unshift(state.nick || DEFAULT_NICK);
  $('escaped-ants').replaceChildren(...escaped.map(nick => createEl('span', '', nick)));
  const rows = [];
  let prevFloor = null;
  ants.forEach((ant, index) => {
    const floor = ant.floor;
    // 두 층 넘게 비어 있으면 빈 층을 한 줄로 줄여 보여 준다
    if (prevFloor !== null && prevFloor - floor > 3)
      rows.push(createEl('div', 'gap', `${formatNumber(prevFloor - floor - 1)}개 층 아무도 없음`));
    prevFloor = floor;
    const isQueen = index === 0,
      row = createEl('div', 'rk' + (ant.me ? ' mine' : isQueen ? ' first' : '')),
      info = createEl('div');
    info.append(
      createEl('div', '', (isQueen ? '여왕개미 · ' : '') + ant.nick + (ant.me ? ' (나)' : '')),
      createEl('div', 'soft', `${API_URL ? ant.rank : index + 1}등 · ${floorMood(floor)}`),
    );
    row.append(createEl('div', 'd', formatNumber(floor) + '층'), info);
    if (!ant.me) {
      const moreButton = createEl('button', 'ghost', '더보기');
      moreButton.setAttribute('aria-label', ant.nick + ' 신고 또는 숨기기');
      moreButton.onclick = () => openCareDialog(ant.nick);
      row.append(moreButton);
    }
    rows.push(row);
  });
  $('ranking-list').replaceChildren(...rows);
  $('ranking-note').textContent = API_URL
    ? remoteError || (ants.length ? '' : '아직 참여한 개미가 없습니다. 첫 여왕이 될 기회예요.')
    : '나를 뺀 개미는 모두 예시예요.';
}
$('join-button').onclick = () => {
  state.join = !state.join;
  save();
  drawRanking();
  syncRanking();
};
