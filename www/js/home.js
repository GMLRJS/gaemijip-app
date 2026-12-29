// 음식 환산과 보유 종목 목록

// ── 환산 ──────────────────────────────────────────────────

// 서울에서 출발하는 편도 거리(km)
const TAXI_TRIPS = [
  { km: 60, place: '인천공항' },
  { km: 90, place: '춘천' },
  { km: 160, place: '대전' },
  { km: 240, place: '강릉' },
  { km: 290, place: '대구' },
  { km: 330, place: '광주' },
  { km: 400, place: '부산' },
];

/** 그 돈으로 택시를 얼마나 타는지. 기본요금 4,800원에 1.6km, 그 뒤로 131m마다 100원 */
function taxiKm(amount) {
  return amount < 4800 ? 0 : 1.6 + ((amount - 4800) / 100) * 0.131;
}

/** @returns {{label: string, sentence: string}} 목록에 붙일 짧은 말과 설명 문장 */
function describeTaxiTrip(amount) {
  const distance = taxiKm(amount);
  if (!distance) return { label: '', sentence: '기본요금도 안 되니 걸어가세요.' };
  const farthest = TAXI_TRIPS.filter(trip => trip.km * 2 <= distance).pop();
  if (!farthest) return { label: '동네 왕복', sentence: '동네 왕복이나 할 돈입니다.' };
  const label = `${farthest.place} 왕복 ${formatNumber(Math.floor(distance / (farthest.km * 2)))}번`;
  return { label, sentence: `서울에서 ${label} 탈 돈입니다.` };
}

/** 몇 개인지 센다. 잃은 돈은 올림, 번 돈은 내림이라 손실은 더 아프고 수익은 더 짜게 나온다. */
const countOf = (food, profit) =>
  profit < 0 ? Math.ceil(-profit / food.price) : Math.floor(profit / food.price);

function formatAmount(food, profit) {
  if (food.kind === 'taxi') return formatNumber(Math.floor(taxiKm(Math.abs(profit)))) + 'km';
  return formatNumber(countOf(food, profit)) + food.unit;
}

/** 큰 물건은 하나 값도 안 되면 목록에서 뺀다. */
function isTooLittle(food, profit) {
  if (food.kind === 'taxi') return taxiKm(Math.abs(profit)) === 0;
  return food.isBig && Math.abs(profit) < food.price;
}

function dateAfterWeeks(weeks) {
  const date = new Date();
  date.setDate(date.getDate() + weeks * 7);
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

/** 자주 먹는 음식: 몇 주를 참거나 즐길 수 있는지로 말한다. */
function describeSmallFood(food, profit) {
  const count = countOf(food, profit);
  const amount = `${food.name} ${formatNumber(count)}${food.unit}`;
  const weeks = Math.ceil(count / food.perWeek);
  const date = dateAfterWeeks(weeks);

  if (profit < 0) {
    return {
      headline: `${amount} 금지`,
      detail: `주 ${food.perWeek}회씩 즐기던 걸 ${formatNumber(weeks)}주 참으면 됩니다. 다음 ${food.name}: ${date}.`,
    };
  }
  if (count) {
    return {
      headline: `${amount} 가능`,
      detail: `주 ${food.perWeek}회씩 쓰면 ${date}쯤 바닥납니다. 팔아야 진짜 돈입니다.`,
    };
  }
  return {
    headline: profit === 0 ? '물만 드세요' : `${food.name} 냄새만 가능`,
    detail: '아직 한 번 쓸 돈도 못 벌었습니다.',
  };
}

/** 큰 물건: 매주 사는 것이 아니라서 사라진 개수만 말한다. */
function describeBigFood(food, profit) {
  const isLoss = profit < 0;
  const headline = `${food.name} ${formatAmount(food, profit)} ${isLoss ? '증발' : '가능'}`;
  if (food.kind === 'taxi') {
    const { sentence } = describeTaxiTrip(Math.abs(profit));
    return { headline, detail: isLoss ? sentence + ' 이제 걸어가세요.' : sentence };
  }
  if (!isLoss) return { headline, detail: '팔아야 진짜 쓸 수 있습니다.' };
  if (/왕복$/.test(food.name)) return { headline, detail: '공항 구경도 못 하고 사라졌습니다.' };
  if (/스위트/.test(food.name)) return { headline, detail: '로비 소파에도 못 앉아봤습니다.' };
  return { headline, detail: '사진도 못 찍어보고 사라졌습니다.' };
}

function createFoodButton(food, index, profit) {
  const trip = food.kind === 'taxi' ? describeTaxiTrip(Math.abs(profit)).label : '';
  const button = createEl('button');
  button.type = 'button';
  button.setAttribute('aria-pressed', index === state.foodIndex);
  button.append(
    createEl('span', 'soft', trip ? `${food.name} · ${trip}` : food.name),
    createEl('b', '', formatAmount(food, profit)),
  );
  button.onclick = () => {
    state.foodIndex = index;
    saveAndRedraw();
  };
  return button;
}

function drawConversion(profit) {
  // 손익이 줄어 고른 물건을 하나도 못 사게 되면 치킨으로 돌아간다
  if (isTooLittle(FOODS[state.foodIndex], profit)) state.foodIndex = 0;
  const food = FOODS[state.foodIndex];
  const { headline, detail } =
    food.isBig && profit ? describeBigFood(food, profit) : describeSmallFood(food, profit);
  $('conversion-title').textContent = headline;
  $('conversion-detail').textContent = detail;
  $('food-list').replaceChildren(
    ...FOODS.map((item, index) =>
      isTooLittle(item, profit) ? null : createFoodButton(item, index, profit),
    ).filter(Boolean),
  );
}

// ── 보유 종목 ─────────────────────────────────────────────

/**
 * 종목 아래에 입력 폼을 편다. 같은 버튼을 다시 누르면 접고, 다른 버튼을 누르면 바꿔 편다.
 * @returns {HTMLFormElement | null} 접기만 했으면 null
 */
function toggleRowForm(row, kind) {
  const openForm = row.querySelector('form');
  if (openForm) openForm.remove();
  if (openForm && openForm.dataset.k === kind) return null;
  const form = createEl('form', 'sec');
  form.dataset.k = kind;
  row.append(form);
  return form;
}

function createLabeledInput(text, id, value) {
  const label = createEl('label', '', text);
  const input = createNumberInput(id, value);
  label.append(input);
  return { label, input };
}

function createAlert() {
  const message = createEl('p');
  message.setAttribute('role', 'alert');
  return message;
}

/** 물타기(buy)·손절(sell) 폼 */
function toggleTradeForm(row, holding, kind) {
  const form = toggleRowForm(row, kind);
  if (!form) return;
  const isBuy = kind === 'buy';
  const price = createLabeledInput(isBuy ? '얼마에 샀나요' : '얼마에 팔았나요', 'trade-price', holding.price);
  const quantity = createLabeledInput('수량', 'trade-quantity', '');
  const fields = createEl('div', 'two');
  const message = createAlert();
  fields.append(price.label, quantity.label);
  form.append(fields, message, createEl('button', 'main', isBuy ? '물타기' : '손절'));

  form.onsubmit = event => {
    event.preventDefault();
    const tradePrice = parseDigits(price.input.value);
    const tradeQuantity = parseDigits(quantity.input.value);
    if (!tradePrice || !tradeQuantity) {
      message.textContent = '가격과 수량을 적어주세요.';
      return;
    }
    if (!isBuy && tradeQuantity > holding.quantity) {
      message.textContent = `가진 ${formatNumber(holding.quantity)}주까지만 팔 수 있어요.`;
      return;
    }
    trade(holding, kind, tradePrice, tradeQuantity);
    saveAndRedraw();
  };
  quantity.input.focus();
}

/** 잘못 적은 값을 바로잡는 폼 */
function toggleEditForm(row, holding, index) {
  const form = toggleRowForm(row, 'edit');
  if (!form) return;
  const fields = [
    { key: 'avgPrice', text: '평단가' },
    { key: 'price', text: '현재가' },
    { key: 'quantity', text: '수량' },
  ]
    // 종가가 자동으로 들어오는 종목은 현재가를 고쳐도 다시 덮이므로 칸을 숨긴다
    .filter(field => !(field.key === 'price' && closingPrices[holding.name]))
    .map(field => ({
      ...field,
      ...createLabeledInput(field.text, `edit-${field.key}-${index}`, holding[field.key]),
    }));
  const message = createAlert();
  form.append(...fields.map(field => field.label), message, createEl('button', 'main', '저장'));

  form.onsubmit = event => {
    event.preventDefault();
    const values = fields.map(({ key, input }) => [key, parseDigits(input.value)]);
    if (!values.every(([, value]) => value > 0)) {
      message.textContent = '0보다 큰 숫자를 적어주세요.';
      return;
    }
    rememberForUndo();
    Object.assign(holding, Object.fromEntries(values));
    saveAndRedraw();
  };
}

function createHoldingRow(holding, index) {
  const row = createEl('div', 'hold');
  const summary = createEl('div', 'row');
  const info = createEl('div');
  const actions = createEl('div', 'minis deal');
  const gain = gainOf(holding);

  info.append(
    createEl('div', '', holding.name),
    createEl(
      'div',
      'soft',
      `평단 ${formatNumber(holding.avgPrice)} · 현재 ${formatNumber(holding.price)} · ${formatNumber(holding.quantity)}주`,
    ),
    createEl(
      'div',
      gain < 0 ? 'downT' : gain > 0 ? 'upT' : 'soft',
      gain < 0 ? '물림' : gain > 0 ? '탈출' : '본전',
    ),
  );
  const addAction = (text, onclick) => {
    const button = createEl('button', 'ghost', text);
    button.setAttribute('aria-label', `${holding.name} ${text}`);
    button.onclick = onclick;
    actions.append(button);
  };
  addAction('물타기', () => toggleTradeForm(row, holding, 'buy'));
  addAction('손절', () => toggleTradeForm(row, holding, 'sell'));
  addAction('수정', () => toggleEditForm(row, holding, index));

  summary.append(info);
  row.append(summary, actions);
  return row;
}

function drawHoldings() {
  $('holding-list').replaceChildren(...state.holdings.map(createHoldingRow));
  if (!state.holdings.length) {
    const text = state.realizedProfit
      ? '들고 있는 종목이 없습니다. 손절한 기록은 남아 있어요.'
      : '아직 물린 데가 없네요. 부럽습니다.';
    $('holding-list').append(createEl('p', 'soft', text));
  }
  $('undo-button').hidden = !state.undo;
  // 현재가를 직접 넣어야 하는 종목이 있을 때만 '현재가' 버튼을 보인다
  $('open-price-dialog').hidden = !state.holdings.some(holding => !closingPrices[holding.name]);
}

/** 손익이 바뀌면 부른다. 상태 문구, 환산표, 종목 목록, 개미집을 모두 다시 그린다. */
function drawHome() {
  const profit = calcProfit();
  const myFloor = floorOf(profit);
  const status = profit < 0 ? floorMood(myFloor) : profit > 0 ? '지상 · 탈출 성공' : '지상 · 본전';
  $('nest-status').textContent = status;
  $('my-ant').setAttribute(
    'aria-label',
    `${state.nick || DEFAULT_NICK}, 내 개미. ${status}. 눌러서 음식으로 환산해 보기`,
  );
  drawConversion(profit);
  drawHoldings();
  drawNest(myFloor, profit);
  if ($('conversion-dialog').open) prepareShareImages();
  checkCelebration();
}
