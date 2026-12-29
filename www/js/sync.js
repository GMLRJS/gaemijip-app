// 서버와 랭킹 주고받기

/** 지금 그려진 개미집. drawNest가 새로 만들고, 움직임과 알현이 이 값을 고쳐 쓴다. */
let nest = { ants: [], width: 0, height: 0, ratio: 1 };
let lastFrameAt = 0;

/**
 * 서버가 준 마지막 랭킹. 아직 못 받았으면 null
 * ants: [{ n: 별명, f: 층, r: 등수 }], esc: 지상으로 나간 별명들, my: 내 항목, ban: 참여 정지 여부
 */
let remote = null;
let remoteError = '';
let pullTimer = 0;

const isHidden = nick => state.hiddenNicks.includes(nick);

/** 숨긴 개미를 뺀 다른 개미들. rank는 서버면 등수, 예시 화면이면 손익 */
function visibleAnts() {
  return (
    API_URL
      ? (remote ? remote.ants : []).map(ant => ({ id: ant.n, floor: ant.f, rank: ant.r }))
      : DEMO_ANTS.map(demo => ({ id: demo[0], floor: floorOf(demo[1]), rank: demo[1] }))
  ).filter(ant => !isHidden(ant.id));
}
function escapedNicks() {
  return (API_URL ? (remote ? remote.esc : []) : DEMO_ESCAPED).filter(nick => !isHidden(nick));
}

/** 내 rank 값. 서버에 아직 반영되지 않았으면 null */
function myRankValue(profit) {
  return API_URL ? (state.join && remote && remote.my ? remote.my.r : null) : profit;
}

let widgetPlugin;

/** 아이폰 홈 화면 위젯에 지금 상태를 넘긴다. */
function updateWidget(data, isJoined, profit) {
  try {
    const capacitor = window.Capacitor;
    if (!IS_APP || !capacitor || capacitor.getPlatform() !== 'ios') return;
    widgetPlugin = widgetPlugin || capacitor.registerPlugin('GaemiWidget');
    widgetPlugin
      .save({
        token: state.token,
        api: API_URL,
        st: !isJoined || data.ban ? 'out' : profit < 0 ? 'in' : 'up',
        data: JSON.stringify(data),
      })
      .catch(() => {});
  } catch {
    // 위젯이 없는 기기에서도 앱은 그대로 돌아야 한다
  }
}

/** 참여 중이면 총 손익만 보내고 랭킹을 받는다. 종목과 수량은 보내지 않는다. */
async function syncRanking() {
  if (!API_URL || !state.done || !state.token) return;
  const isJoined = !!(state.join && hasRecord());
  try {
    const profit = Math.round(calcProfit()),
      data = await postApi(isJoined ? { join: true, pl: profit } : {}, '/nest');
    remote = data;
    updateWidget(data, isJoined, profit);
    remoteError = data.ban ? '운영자가 랭킹 참여를 정지했어요.' : '';
    if (data.nick && data.nick !== state.nick) {
      state.nick = data.nick;
      save();
      $('my-page-button').textContent = $('my-nick').textContent = state.nick;
    }
  } catch (error) {
    remoteError = describeError(error);
  }
  if (!$('nest').hidden && !currentAudience) drawHome();
  if (!$('rank').hidden) drawRanking();
}

/** 종목을 연달아 고칠 때 요청이 몰리지 않게 0.5초 모았다가 한 번만 보낸다. */
function syncRankingSoon() {
  clearTimeout(pullTimer);
  pullTimer = setTimeout(syncRanking, 500);
}

setInterval(() => {
  if (!document.hidden) syncRanking();
}, 60000);
