// 되돌리기, 현재가 한꺼번에 고치기, 신고·숨기기, 환산 창 열고 닫기

$('undo').onclick = () => {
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
$('goP').onclick = () => {
  $('pxE').textContent = '';
  $('pxL').replaceChildren(
    ...state.holdings
      .filter(holding => !closingPrices[holding.name])
      .map((holding, index) => {
        const label = createEl('label', 'pxrow');
        const input = createNumberInput('px' + index, holding.price);
        input.onfocus = () => input.select();
        input.dataset.name = holding.name;
        label.append(createEl('span', '', holding.name), input);
        return label;
      }),
  );
  $('pxD').showModal();
};
$('pxX').onclick = () => $('pxD').close();
$('pxF').onsubmit = event => {
  event.preventDefault();
  const entries = [...$('pxL').querySelectorAll('input')].map(input => [
    input.dataset.name,
    parseDigits(input.value),
  ]);
  if (!entries.every(([, price]) => price > 0)) {
    $('pxE').textContent = '0보다 큰 숫자를 적어주세요.';
    return;
  }
  rememberForUndo();
  entries.forEach(([name, price]) => {
    const holding = state.holdings.find(candidate => candidate.name === name);
    if (holding) holding.price = price;
  });
  $('pxD').close();
  saveAndRedraw();
};

/** 신고·숨기기 창에 떠 있는 개미의 별명 */
let careNick = '';

function openCareDialog(nick) {
  careNick = nick;
  $('careN').textContent = nick;
  $('careM').textContent = '';
  $('careW').replaceChildren(
    ...['욕설·혐오', '개인정보', '사칭', '홍보', '기타'].map(reason => {
      const button = createEl('button', 'chip', reason + ' 신고');
      button.onclick = async () => {
        if (!API_URL) {
          $('careM').textContent = '시험 화면이라 신고를 보내지 않았어요.';
          return;
        }
        try {
          await postApi({ nick: careNick, why: reason }, '/report');
          $('careM').textContent = '신고했어요. 운영자가 확인합니다.';
        } catch (error) {
          $('careM').textContent = describeError(error);
        }
      };
      return button;
    }),
  );
  $('care').showModal();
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
  $('hidSec').hidden = !hidden.length;
  $('hidL').replaceChildren(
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
$('careH').onclick = () => {
  state.hiddenNicks = [...new Set([...state.hiddenNicks, careNick])];
  $('care').close();
  refreshAfterHide();
};
$('careX').onclick = () => $('care').close();
$('cv').addEventListener('click', event => {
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
      $('pol').showModal();
      $('pol').scrollTop = 0;
    }),
);
$('polX').onclick = () => $('pol').close();
$('dlgX').onclick = () => $('dlg').close();
$('shK').onclick = () => share('k');
$('shI').onclick = () => share('i');
$('ant').onclick = () => {
  drawHome();
  $('copied').textContent = '';
  $('shImg').hidden = true;
  $('dlg').showModal();
  prepareShareImages();
};
$('close').onclick = () => $('dlg').close();
$('dlg').onclick = event => {
  if (event.target === $('dlg')) $('dlg').close();
};
$('dlg').addEventListener('close', () => checkCelebration());
