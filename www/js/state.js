// 공통 함수, 저장 데이터, 손익 계산

const $ = id => document.getElementById(id);

const createEl = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

const formatNumber = value => Math.round(value).toLocaleString('ko-KR');

/** 입력칸의 글자에서 숫자만 읽는다. */
const parseDigits = text => +text.replace(/\D/g, '');

/** 입력 중인 숫자에 쉼표를 넣는다. 빈칸이면 0이 아니라 빈칸으로 둔다. */
const withCommas = value => {
  const digits = String(value).replace(/\D/g, '').slice(0, 10);
  return digits ? Number(digits).toLocaleString('ko-KR') : '';
};

/** 치는 대로 쉼표가 붙는 숫자 입력칸 */
function createNumberInput(id, value) {
  const input = createEl('input');
  input.id = id;
  input.inputMode = 'numeric';
  input.maxLength = 13;
  input.autocomplete = 'off';
  input.value = withCommas(value);
  input.oninput = () => {
    input.value = withCommas(input.value);
  };
  return input;
}

// ── 실행 환경 ─────────────────────────────────────────────

// 주소에 ?demo를 붙이면 서버 없이 예시 개미들로 움직인다. 저장 칸도 따로 써서 실제 기록을 건드리지 않는다
const IS_DEMO = /[?&]demo\b/.test(location.search);
const STORAGE_KEY = IS_DEMO ? 'gaemi2demo' : 'gaemi2';
const DEFAULT_NICK = '개미1';

// 웹은 build.py가, 앱은 gaemijip-app의 make.py가 이 값들을 넣는다
const IS_APP = !!window.GAEMI_APP;
const BASE_URL = window.GAEMI_BASE || '';
const API_URL = IS_DEMO ? '' : window.GAEMI_API || '';

let inviteCode = '';
try {
  inviteCode = localStorage.gaemiCode || '';
} catch {
  // 저장소가 막힌 브라우저에서도 화면은 떠야 한다
}

function withInviteCode(headers = {}) {
  return inviteCode ? { ...headers, 'x-gaemi-key': inviteCode } : headers;
}

function fetchFile(path) {
  return fetch(BASE_URL + path, IS_APP ? { headers: withInviteCode() } : { cache: 'no-store' });
}

/** 서버가 알려 준 이유가 있으면 그대로, 연결이나 응답 형식이 문제면 offlineText를 보여 준다. */
function describeError(error, offlineText = '서버에 연결하지 못했어요.') {
  return error instanceof TypeError || error instanceof SyntaxError ? offlineText : error.message;
}

// ── 환산할 음식·물건 ──────────────────────────────────────

// [이름, 단위, 가격, 주당 횟수, 큰 물건이면 1, 종류]
// 저장 데이터에도 이 모양으로 들어가므로 칸 순서를 바꾸면 안 된다
const FOOD_ROWS = [
  ['치킨', '마리', 23000, 1],
  ['소주', '병', 5000, 3],
  ['삼겹살', '인분', 18000, 2],
  ['국밥', '그릇', 10000, 2],
  ['아메리카노', '잔', 4500, 5],
  ['마라탕', '그릇', 13000, 1],
  ['엽떡', '통', 14000, 1],
  ['영화표', '장', 15000, 1],
  ['운동화', '켤레', 120000, 1, 1],
  ['무선 이어폰', '개', 250000, 1, 1],
  ['스마트폰', '대', 1500000, 1, 1],
  ['중고차', '대', 10000000, 1, 1],
  ['택시', 'km', 763, 1, 1, 'taxi'],
  ['제주 왕복', '번', 100000, 1, 1],
  ['삿포로 왕복', '번', 400000, 1, 1],
  ['방콕 왕복', '번', 450000, 1, 1],
  ['파리 왕복', '번', 1300000, 1, 1],
  ['뉴욕 왕복', '번', 1600000, 1, 1],
  ['신라호텔 스위트룸', '박', 1200000, 1, 1],
];

const FOODS = FOOD_ROWS.map(([name, unit, price, perWeek, isBig, kind]) => ({
  name,
  unit,
  price,
  perWeek,
  isBig: !!isBig,
  kind,
}));

// ── 저장 데이터 ───────────────────────────────────────────

/**
 * @typedef {object} Holding 보유 종목
 * @property {string} name
 * @property {number} avgPrice 평단가
 * @property {number} price 현재가
 * @property {number} quantity
 */

function createEmptyState() {
  return {
    nick: '',
    token: '', // 서버가 나를 알아보는 암호값
    done: false, // 첫 설정을 마쳤는지
    join: false, // 랭킹에 참여 중인지
    /** @type {Holding[]} */
    holdings: [],
    realizedProfit: 0, // 팔아서 확정된 손익
    foodIndex: 0,
    hiddenNicks: [],
    bell: false,
    undo: '', // 바로 전 종목 상태 (JSON)
    // 축하 창을 띄울지 가리는 값. 한 번도 확인한 적 없으면 undefined
    lastSide: undefined, // 'up' | 'down'
    wasQueen: undefined,
  };
}

// 저장 형식의 짧은 이름(h, real, f …)은 이미 나간 앱과 백업 코드가 쓰고 있어 바꾸지 않는다.
// 읽고 쓸 때만 아래 함수들로 바꾸고, 나머지 코드는 풀어 쓴 이름을 쓴다.
const toSavedHolding = ({ name, avgPrice, price, quantity }) => [name, avgPrice, price, quantity];
const fromSavedHolding = ([name, avgPrice, price, quantity]) => ({ name, avgPrice, price, quantity });

function toSaved(current) {
  return {
    nick: current.nick,
    token: current.token || undefined,
    done: current.done,
    join: current.join,
    h: current.holdings.map(toSavedHolding),
    real: current.realizedProfit,
    f: current.foodIndex,
    foods: FOOD_ROWS,
    hide: current.hiddenNicks,
    bell: current.bell,
    undo: current.undo,
    was: current.lastSide,
    wasQ: current.wasQueen,
  };
}

function fromSaved(saved) {
  // 음식 목록은 앱을 고칠 때마다 달라지므로, 저장된 번호가 아니라 이름으로 다시 찾는다
  const foodName = saved.foods[saved.f][0];
  return {
    nick: saved.nick,
    token: saved.token || '',
    done: !!saved.done,
    join: !!saved.join,
    holdings: saved.h.map(fromSavedHolding),
    realizedProfit: Number.isFinite(saved.real) ? saved.real : 0,
    foodIndex: Math.max(
      0,
      FOODS.findIndex(food => food.name === foodName),
    ),
    hiddenNicks: Array.isArray(saved.hide) ? saved.hide : [],
    bell: !!saved.bell,
    undo: saved.undo || '',
    lastSide: saved.was,
    wasQueen: saved.wasQ,
  };
}

/** 백업 코드는 사용자가 직접 붙여 넣으므로, 화면이 깨질 값은 여기서 걸러 낸다. */
function isValidSave(saved) {
  const isPositive = value => Number.isFinite(value) && value > 0;
  const isHolding = row =>
    Array.isArray(row) &&
    typeof row[0] === 'string' &&
    row.slice(1, 4).length === 3 &&
    row.slice(1, 4).every(isPositive);
  const isFood = row => Array.isArray(row) && typeof row[0] === 'string' && row[2] > 0 && row[3] > 0;

  return (
    saved &&
    typeof saved.nick === 'string' &&
    Array.isArray(saved.h) &&
    saved.h.length < 500 &&
    saved.h.every(isHolding) &&
    Array.isArray(saved.foods) &&
    saved.foods.length >= 1 &&
    saved.foods.length <= 30 &&
    saved.foods.every(isFood) &&
    Number.isInteger(saved.f) &&
    saved.f >= 0 &&
    saved.f < saved.foods.length
  );
}

let state = createEmptyState();
try {
  const saved = JSON.parse(localStorage[STORAGE_KEY] || 'null');
  if (isValidSave(saved)) state = fromSaved(saved);
} catch {
  // 저장된 값이 깨졌으면 처음부터 시작한다
}

function save() {
  try {
    localStorage[STORAGE_KEY] = JSON.stringify(toSaved(state));
  } catch {
    // 저장하지 못해도 지금 화면은 계속 쓸 수 있게 둔다
  }
}

/** 종목을 바꾸기 직전에 부른다. '방금 한 것 되돌리기'는 한 단계만 지원한다. */
function rememberForUndo() {
  state.undo = JSON.stringify({ h: state.holdings.map(toSavedHolding), real: state.realizedProfit });
}

// ── 손익과 층수 ───────────────────────────────────────────

/** 종목이 있거나, 다 팔았어도 확정 손익이 남아 있으면 참 */
const hasRecord = () => state.holdings.length > 0 || !!state.realizedProfit;

/** 물타기(buy)는 평단가를 다시 계산하고, 손절(sell)은 손익을 확정한다. */
function trade(holding, kind, price, quantity) {
  rememberForUndo();
  if (kind === 'buy') {
    const total = holding.quantity + quantity;
    holding.avgPrice = (holding.avgPrice * holding.quantity + price * quantity) / total;
    holding.quantity = total;
    return;
  }
  state.realizedProfit += Math.round((price - holding.avgPrice) * quantity);
  holding.quantity -= quantity;
  if (holding.quantity <= 0) state.holdings = state.holdings.filter(other => other !== holding);
}

const gainOf = holding => (holding.price - holding.avgPrice) * holding.quantity;

/** 보유 종목의 평가 손익과 이미 확정된 손익을 더한 값 */
function calcProfit() {
  return state.holdings.reduce((sum, holding) => sum + gainOf(holding), 0) + state.realizedProfit;
}

// server.py의 UNIT, DEEP과 같은 값이어야 내 화면과 랭킹의 층수가 맞는다
const LOSS_PER_FLOOR = 200000;
const DEEPEST_FLOOR = 500;

/** 손실 20만원마다 한 층씩 내려간다. 0은 땅 위 */
function floorOf(profit) {
  return profit < 0 ? Math.min(DEEPEST_FLOOR, Math.ceil(-profit / LOSS_PER_FLOOR)) : 0;
}

function floorMood(floor) {
  if (floor === 1) return '아직 햇빛은 듦';
  if (floor === 2) return '곰팡이 시작';
  if (floor === 3) return '침수';
  if (floor === 4) return '산소 부족';
  if (floor < 10) return '지하수와 합류';
  if (floor < 50) return '화석 발견';
  if (floor < DEEPEST_FLOOR) return '맨틀 진입';
  return '내핵 도착';
}
