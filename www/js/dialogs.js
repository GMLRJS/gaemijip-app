// 되돌리기, 현재가 한꺼번에 고치기, 신고·숨기기, 환산 창 열고 닫기

$('undo-button').onclick = () => {
  try {
    const previous = JSON.parse(state.undo);
    state.holdings = previous.h.map(fromSavedHolding);
    state.realizedProfit = previous.real;
  } catch {
    // 되돌릴 기록이 깨졌으면 지금 상태를 그대로 둔다
  }
  state.undo = '';
  applyClosingPrices();
  saveAndRedraw();
};
$('open-price-dialog').onclick = () => {
  $('price-error').textContent = '';
  $('price-list').replaceChildren(
    ...state.holdings
      .filter(holding => !closingPrices[holding.name])
      .map((holding, index) => {
        const label = createEl('label', 'pxrow');
        const input = createNumberInput(`new-price-${index}`, holding.price);
        input.onfocus = () => input.select();
        input.dataset.name = holding.name;
        label.append(createEl('span', '', holding.name), input);
        return label;
      }),
  );
  $('price-dialog').showModal();
};
$('price-close').onclick = () => $('price-dialog').close();
$('price-form').onsubmit = event => {
  event.preventDefault();
  const entries = [...$('price-list').querySelectorAll('input')].map(input => [
    input.dataset.name,
    parseDigits(input.value),
  ]);
  if (!entries.every(([, price]) => price > 0)) {
    $('price-error').textContent = '0보다 큰 숫자를 적어주세요.';
    return;
  }
  rememberForUndo();
  entries.forEach(([name, price]) => {
    const holding = state.holdings.find(candidate => candidate.name === name);
    if (holding) holding.price = price;
  });
  $('price-dialog').close();
  saveAndRedraw();
};

/** 신고·숨기기 창에 떠 있는 개미의 별명 */
let careNick = '';

function openCareDialog(nick) {
  careNick = nick;
  $('care-nick').textContent = nick;
  $('care-message').textContent = '';
  $('care-reasons').replaceChildren(
    ...['욕설·혐오', '개인정보', '사칭', '홍보', '기타'].map(reason => {
      const button = createEl('button', 'chip', reason + ' 신고');
      button.onclick = async () => {
        if (!API_URL) {
          $('care-message').textContent = '시험 화면이라 신고를 보내지 않았어요.';
          return;
        }
        try {
          await postApi({ nick: careNick, why: reason }, '/report');
          $('care-message').textContent = '신고했어요. 운영자가 확인합니다.';
        } catch (error) {
          $('care-message').textContent = describeError(error);
        }
      };
      return button;
    }),
  );
  $('care-dialog').showModal();
}
function refreshAfterHide() {
  save();
  drawHiddenList();
  if (!$('nest').hidden) drawHome();
  if (!$('rank').hidden) drawRanking();
}

/** 내 주식 관리 화면의 숨긴 개미 목록 */
function drawHiddenList() {
  const hidden = state.hiddenNicks;
  $('hidden-ants').hidden = !hidden.length;
  $('hidden-ant-list').replaceChildren(
    ...hidden.map(nick => {
      const row = createEl('div', 'row'),
        button = createEl('button', 'ghost', '다시 보기');
      button.setAttribute('aria-label', nick + ' 다시 보기');
      button.onclick = () => {
        state.hiddenNicks = state.hiddenNicks.filter(hiddenNick => hiddenNick !== nick);
        refreshAfterHide();
      };
      row.append(createEl('div', '', nick), button);
      return row;
    }),
  );
}
$('care-hide').onclick = () => {
  state.hiddenNicks = [...new Set([...state.hiddenNicks, careNick])];
  $('care-dialog').close();
  refreshAfterHide();
};
$('care-close').onclick = () => $('care-dialog').close();
$('nest-canvas').addEventListener('click', event => {
  if (currentAudience) return;
  // 개미는 캔버스 그림이라 누를 수 없으므로, 누른 곳에서 가장 가까운 개미를 찾는다
  const nearest = nest.ants
    .filter(ant => ant.id !== '#me')
    .map(ant => [Math.hypot(ant.cx + ant.offset - event.offsetX, ant.y - event.offsetY), ant])
    .sort((a, b) => a[0] - b[0])[0];
  if (nearest && nearest[0] < 34) openCareDialog(nearest[1].id);
});
document.querySelectorAll('.polBtn').forEach(
  button =>
    (button.onclick = () => {
      $('policy-dialog').showModal();
      $('policy-dialog').scrollTop = 0;
    }),
);
$('policy-close').onclick = () => $('policy-dialog').close();
$('conversion-close-icon').onclick = () => $('conversion-dialog').close();
$('share-kakao').onclick = () => share('k');
$('share-instagram').onclick = () => share('i');
$('my-ant').onclick = () => {
  drawHome();
  $('share-message').textContent = '';
  $('share-image').hidden = true;
  $('conversion-dialog').showModal();
  prepareShareImages();
};
$('conversion-close').onclick = () => $('conversion-dialog').close();
$('conversion-dialog').onclick = event => {
  if (event.target === $('conversion-dialog')) $('conversion-dialog').close();
};
$('conversion-dialog').addEventListener('close', () => checkCelebration());
