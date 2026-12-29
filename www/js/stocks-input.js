// 종가 반영과 종목 추가.
// 같은 입력칸이 두 화면에 있어 id 앞부분(prefix)으로 나눈다: setup = 첫 설정, add = 내 주식 관리

/** 종목 이름 → 종가. 서버에서 받지 못했으면 비어 있고, 그때는 현재가를 직접 적는다. */
let closingPrices = {};

['setup', 'add']
  .flatMap(prefix => [`${prefix}-avg-price`, `${prefix}-price`, `${prefix}-quantity`])
  .forEach(id =>
    $(id).addEventListener('input', event => {
      const input = event.target;
      // 쉼표가 새로 끼면 커서가 밀리므로, 커서 뒤에 남은 숫자 개수를 기준으로 제자리에 돌려놓는다
      let digitsAfterCaret = input.value.slice(input.selectionStart).replace(/\D/g, '').length;
      const text = withCommas(input.value);
      input.value = text;
      let caret = text.length;
      while (digitsAfterCaret > 0 && caret > 0) {
        caret--;
        if (/\d/.test(text[caret])) digitsAfterCaret--;
      }
      input.setSelectionRange(caret, caret);
    }),
  );

/** 종가를 아는 종목이면 현재가 칸을 숨기고 대신 채운다. */
function syncPriceField(prefix) {
  const price = closingPrices[$(`${prefix}-name`).value.trim()];
  const field = $(`${prefix}-price`).parentElement;
  field.hidden = !!price;
  if (price) $(`${prefix}-price`).value = withCommas(price);
  // 자동으로 채웠던 값만 지운다. 사용자가 직접 적은 값은 종목 이름을 고쳐도 남긴다
  else if (field.dataset.auto) $(`${prefix}-price`).value = '';
  field.dataset.auto = price ? '1' : '';
}

function applyClosingPrices() {
  state.holdings.forEach(holding => {
    if (closingPrices[holding.name]) holding.price = closingPrices[holding.name];
  });
}

async function loadPrices() {
  try {
    const response = await fetchFile('prices.json');
    if (!response.ok) return;
    const data = await response.json();
    if (!data || typeof data.p !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(data.date)) return;

    closingPrices = Object.fromEntries(
      Object.entries(data.p).filter(([, price]) => Number.isFinite(price) && price > 0),
    );
    applyClosingPrices();
    save();
    ['setup', 'add'].forEach(syncPriceField);

    const [, month, day] = data.date.split('-').map(Number);
    const source = data.src === 'fsc' ? '금융위원회 주식시세정보(공공데이터포털)' : '한국거래소';
    $('setup-price-note').textContent = $('add-price-note').textContent =
      `${month}월 ${day}일 종가를 자동으로 씁니다. 출처: ${source}`;
    if (state.done && !$('nest').hidden) drawHome();
  } catch {
    // 종가를 못 받아도 현재가를 직접 적어 쓸 수 있으므로 알리지 않는다
  }
}

/** 입력칸의 종목을 추가한다. 이미 있는 종목이면 수량을 더하고 평단가를 다시 계산한다. */
function addStock(prefix) {
  syncPriceField(prefix);
  const name = $(`${prefix}-name`).value.trim();
  const [avgPrice, price, quantity] = ['avg-price', 'price', 'quantity'].map(field =>
    parseDigits($(`${prefix}-${field}`).value),
  );
  const message = $(`${prefix}-error`);

  if (!STOCK_NAMES.includes(name)) {
    message.textContent = '국장 종목 이름을 목록에서 골라주세요.';
    return false;
  }
  if (!(avgPrice > 0 && price > 0 && quantity > 0)) {
    message.textContent = '평단가와 수량을 모두 적어주세요. 현재가 칸이 보이면 그것도 적어주세요.';
    return false;
  }

  // 첫 설정 화면에는 되돌리기 버튼이 없다
  if (prefix === 'add') rememberForUndo();
  const existing = state.holdings.find(holding => holding.name === name);
  if (existing) {
    const total = existing.quantity + quantity;
    existing.avgPrice = Math.round((existing.avgPrice * existing.quantity + avgPrice * quantity) / total);
    existing.price = price;
    existing.quantity = total;
  } else {
    state.holdings.push({ name, avgPrice, price, quantity });
  }

  message.textContent = '';
  ['name', 'avg-price', 'price', 'quantity'].forEach(field => ($(`${prefix}-${field}`).value = ''));
  syncPriceField(prefix);
  save();
  return true;
}

/** 첫 설정 화면에서 지금까지 넣은 종목 */
function drawOnboardingList() {
  $('setup-skip').hidden = state.holdings.length > 0;
  $('setup-list').replaceChildren(
    ...state.holdings.map((holding, index) => {
      const row = createEl('div', 'row');
      const info = createEl('div');
      const deleteButton = createEl('button', 'ghost', '삭제');
      info.append(
        createEl('div', '', holding.name),
        createEl(
          'div',
          'soft',
          `평단 ${formatNumber(holding.avgPrice)} · ${formatNumber(holding.quantity)}주`,
        ),
      );
      deleteButton.type = 'button';
      deleteButton.setAttribute('aria-label', holding.name + ' 삭제');
      deleteButton.onclick = () => {
        state.holdings.splice(index, 1);
        save();
        drawOnboardingList();
      };
      row.append(info, deleteButton);
      return row;
    }),
  );
}

function saveAndRedraw() {
  save();
  drawHome();
  syncRankingSoon();
}

$('add-form').onsubmit = event => {
  event.preventDefault();
  if (addStock('add')) saveAndRedraw();
};
