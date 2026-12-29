// 첫 설정, 백업, 화면 이동. 마지막 줄에서 앱을 시작한다

// 주소의 # 뒤 이름 → [제목, 설명]. 첫 화면(nest)은 제목 줄이 없어 여기 없다
const SCREENS = {
  my: ['내 주식 관리', ''],
  rank: ['지상으로 탈출한 개미', '얼마 벌었는지는 안 궁금합니다.'],
  nonsense: ['나는 국장 고수다', ''],
  report: ['장국추천 성적표', '추천하고 일주일 뒤에 어떻게 됐는지 봅니다.'],
};

let onboardingStep = 0; // 0 별명, 1 종목
let isNickOnly = false; // 예전 기록은 있는데 별명만 서버에 없는 사용자. 종목 입력은 건너뛴다
const ONBOARDING_TEXTS = [
  ['뭐라고 부를까요?', '커뮤니티에서도 이 별명을 씁니다.'],
  ['어디에 물리셨나요?', '코스피와 코스닥 종목만 있어요.'],
];

/** 다른 화면을 모두 숨기고 첫 설정의 현재 단계를 보인다. */
function showOnboarding() {
  $('nest').hidden =
    $('nonsense').hidden =
    $('report').hidden =
    $('my').hidden =
    $('rank').hidden =
    $('escaped-ants').hidden =
    $('nest-header').hidden =
    $('nest-field').hidden =
      true;
  $('setup').hidden = $('page-header').hidden = false;
  document.querySelector('nav').hidden = true;
  $('my-page-button').hidden = true;
  $('setup-nick-form').hidden = onboardingStep !== 0;
  $('setup-stock-form').hidden = onboardingStep !== 1;
  $('page-title').textContent = ONBOARDING_TEXTS[onboardingStep][0];
  $('page-description').textContent = ONBOARDING_TEXTS[onboardingStep][1];
  if (onboardingStep === 0) {
    $('setup-nick').placeholder = DEFAULT_NICK;
    $('setup-nick').value = state.nick === DEFAULT_NICK ? '' : state.nick;
  }
  if (onboardingStep === 1) drawOnboardingList();
  scrollTo(0, 0);
}

function finishOnboarding(screen) {
  state.done = true;
  isNickOnly = false;
  save();
  if (location.hash === '#' + screen) route();
  else location.hash = screen;
}

let isClaiming = false; // 별명 등록 버튼을 연달아 눌러도 한 번만 보낸다

/** 요청마다 내 암호값(token)을 함께 보낸다. 서버가 거절하면 서버가 준 이유로 오류를 던진다. */
async function postApi(body, path = '/nick') {
  const response = await fetch(API_URL + path, {
      method: 'POST',
      headers: withInviteCode({ 'content-type': 'application/json' }),
      body: JSON.stringify({ token: state.token, ...body }),
    }),
    data = await response.json();
  if (!response.ok) throw new Error(data.error || '잠시 뒤 다시 해주세요.');
  return data;
}

/**
 * 암호값을 만들어 별명을 등록한다. 비워 보내면 서버가 번호 붙은 별명을 준다.
 * 암호값은 요청 전에 저장한다. 응답을 못 받고 다시 시도해도 같은 사람으로 이어지게 하려는 것이다.
 */
async function claimNick(nick) {
  if (!state.token) {
    state.token = [...crypto.getRandomValues(new Uint8Array(32))]
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
    save();
  }
  return (await postApi({ nick })).nick;
}
$('setup-nick-form').onsubmit = async event => {
  event.preventDefault();
  if (isClaiming) return;
  const nick = $('setup-nick').value.trim(),
    message = $('setup-nick-error');
  message.textContent = '';
  if (nick && ([...nick].length < 2 || !/^[가-힣a-zA-Z0-9_]+$/.test(nick))) {
    message.textContent = '한글, 영문, 숫자로 2자 이상 적어주세요.';
    return;
  }
  isClaiming = true;
  try {
    state.nick = API_URL ? await claimNick(nick) : nick || DEFAULT_NICK;
    save();
    // 앱은 별명 등록을 마친 뒤 종가와 추천을 한 번 더 받는다
    if (IS_APP) {
      loadPrices();
      loadIssues();
      loadScore();
    }
    if (isNickOnly) finishOnboarding('nest');
    else {
      onboardingStep = 1;
      showOnboarding();
    }
  } catch (error) {
    message.textContent = describeError(error, '서버에 연결하지 못했어요. 잠시 뒤 다시 해주세요.');
  } finally {
    isClaiming = false;
  }
};
$('setup-stock-form').onsubmit = event => {
  event.preventDefault();
  if (addStock('setup')) {
    drawOnboardingList();
    $('setup-name').focus();
  }
};
$('setup-finish').onclick = () => {
  const hasTyped = ['setup-name', 'setup-avg-price', 'setup-quantity'].some(id => $(id).value.trim());
  if ((hasTyped || !state.holdings.length) && !addStock('setup')) return;
  finishOnboarding('nest');
};
$('setup-skip').onclick = () => {
  state.holdings = [];
  finishOnboarding('nonsense');
};
$('my-page-button').onclick = () => {
  location.hash = 'my';
};
$('wipe-button').onclick = () => {
  $('wipe-confirm').hidden = false;
  $('wipe-cancel').focus();
};
$('wipe-cancel').onclick = () => {
  $('wipe-confirm').hidden = true;
};
$('wipe-confirm-button').onclick = async () => {
  if (API_URL && state.token) {
    try {
      await postApi({ remove: true });
    } catch {
      $('wipe-message').textContent = '서버에서 지우지 못했어요. 잠시 뒤 다시 해주세요.';
      return;
    }
  }
  try {
    delete localStorage[STORAGE_KEY];
  } catch {
    // 저장소가 막혀 있으면 지울 것도 없다
  }
  state = createEmptyState();
  $('wipe-confirm').hidden = true;
  $('backup-code').value = '';
  $('backup-message').textContent = '';
  onboardingStep = 0;
  isNickOnly = false;
  showOnboarding();
};

// 백업 코드는 저장 데이터를 base64로 바꾼 것이다. btoa는 한글을 못 다뤄 UTF-8 바이트로 먼저 바꾼다
$('backup-button').onclick = async () => {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(toSaved(state)))));
  $('backup-code').value = code;
  try {
    await navigator.clipboard.writeText(code);
    $('backup-message').textContent = '백업 코드를 복사했어요.';
  } catch {
    $('backup-code').select();
    $('backup-message').textContent = '위 코드를 길게 눌러 복사하세요.';
  }
};
$('restore-button').onclick = () => {
  try {
    const saved = JSON.parse(decodeURIComponent(escape(atob($('backup-code').value.trim()))));
    if (!isValidSave(saved)) throw 0;
    state = fromSaved(saved);
    state.done = true;
    applyClosingPrices();
    saveAndRedraw();
    $('my-page-button').textContent = $('my-nick').textContent = state.nick || DEFAULT_NICK;
    $('backup-message').textContent = '되돌렸어요.';
  } catch {
    $('backup-message').textContent = '코드가 맞지 않아요. 전체를 빠짐없이 붙여넣었는지 확인해주세요.';
  }
};

// 종목이 2천 개가 넘어 자동 완성 목록에는 맞는 것 20개만 넣는다
['setup', 'add'].forEach(prefix =>
  $(`${prefix}-name`).addEventListener('input', event => {
    syncPriceField(prefix);
    const query = event.target.value.trim();
    $('stock-options').replaceChildren(
      ...(query
        ? STOCK_NAMES.filter(name => name.toLowerCase().includes(query.toLowerCase())).slice(0, 20)
        : []
      ).map(name => {
        const option = createEl('option');
        option.value = name;
        return option;
      }),
    );
  }),
);

/** 주소의 #에 맞는 화면을 보인다. 첫 설정을 마치지 않았으면 그 화면으로 보낸다. */
function route() {
  if (API_URL && state.done && !state.token) {
    isNickOnly = true;
    onboardingStep = 0;
    showOnboarding();
    return;
  }
  if (!state.done) {
    if (state.nick && onboardingStep === 0 && (!API_URL || state.token)) onboardingStep = 1;
    showOnboarding();
    return;
  }
  $('setup').hidden = true;
  document.querySelector('nav').hidden = $('my-page-button').hidden = false;
  $('my-page-button').textContent = state.nick || DEFAULT_NICK;
  const screen = SCREENS[location.hash.slice(1)] ? location.hash.slice(1) : 'nest';
  ['nest', 'rank', 'nonsense', 'report', 'my'].forEach(id => ($(id).hidden = id !== screen));
  $('nest-header').hidden = $('nest-field').hidden = screen !== 'nest';
  $('page-header').hidden = screen === 'nest';
  if (SCREENS[screen]) {
    $('page-title').textContent = SCREENS[screen][0];
    $('page-description').textContent = SCREENS[screen][1];
  }
  document
    .querySelectorAll('nav a')
    .forEach(link =>
      link.hash === '#' + screen
        ? link.setAttribute('aria-current', 'page')
        : link.removeAttribute('aria-current'),
    );
  scrollTo(0, 0);
  $('escaped-ants').hidden = screen !== 'rank';
  $('my-nick').textContent = state.nick || DEFAULT_NICK;
  drawHiddenList();
  if (screen === 'rank') {
    drawRanking();
    syncRanking();
  }
  if (screen === 'my') drawHome();
  if (screen === 'nest') {
    drawHome();
    syncRanking();
  }
}

addEventListener('hashchange', route);
addEventListener('resize', () => {
  if (state.done && !$('nest').hidden && !currentAudience && $('nest-canvas').clientWidth !== nest.width)
    drawHome();
});

if (IS_DEMO && !state.done)
  Object.assign(state, {
    nick: '개미1',
    done: true,
    join: true,
    holdings: [{ name: '시험종목', avgPrice: 72000, price: 60000, quantity: 40 }],
  });
route();
loadPrices();
// 한글 글꼴은 여러 파일로 나뉘어 있고, 캔버스에 처음 쓴 글자의 파일은 그린 뒤에야 온다.
// fonts.ready는 그보다 먼저 끝날 수 있어서, 파일이 도착할 때마다 다시 그린다
document.fonts?.addEventListener('loadingdone', () => {
  if (state.done && !$('nest').hidden && !currentAudience) drawHome();
});
