// 공유 이미지 만들기와 보내기, 아침 알림. 종류(kind)는 k = 카카오톡, i = 인스타 스토리

const shareImages = {};
let shareImageRun = 0; // 만드는 중에 손익이 바뀌면 앞서 만들던 것을 버리려고 센다
let shareImageUrl = '';

/** 글자가 maxWidth에 들어갈 때까지 크기를 줄인다. */
function fitFont(ctx, text, maxWidth, size, family) {
  do {
    ctx.font = size + 'px ' + family;
  } while (ctx.measureText(text).width > maxWidth && (size -= 2) > 18);
}

/** 공유 이미지 한 장. 카카오톡은 1080x1350, 인스타 스토리는 1080x1920 */
function drawPoster(isStory) {
  const width = 1080,
    height = isStory ? 1920 : 1350,
    canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d'),
    rootStyle = getComputedStyle(document.documentElement),
    cssColor = name => rootStyle.getPropertyValue(name).trim(),
    displayFont = cssColor('--display'),
    bodyFont = cssColor('--body'),
    profit = calcProfit(),
    isLoss = profit < 0,
    top = isStory ? 250 : 30,
    groundY = top + 230;
  ctx.fillStyle = cssColor('--sky');
  ctx.fillRect(0, 0, width, groundY);
  const gradient = ctx.createLinearGradient(0, groundY, 0, height);
  const soilColor = SOIL_COLORS[Math.max(1, soilStage(floorOf(profit)))];
  gradient.addColorStop(0, soilColor);
  gradient.addColorStop(0.45, soilColor);
  gradient.addColorStop(0.75, '#20141b');
  gradient.addColorStop(1, '#12090e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, groundY, width, height - groundY);
  for (let band = 0; band < 3; band++)
    drawSoil(
      ctx,
      width,
      groundY + 20 + band * 130,
      130,
      Math.max(1, floorOf(profit)) + band * 1000 * (floorOf(profit) >= 500),
    );
  ctx.textBaseline = 'middle';
  ctx.fillStyle = cssColor('--ink');
  ctx.textAlign = 'center';
  ctx.font = '118px ' + displayFont;
  ctx.fillText('개미집', width / 2, top + 80);
  fitFont(ctx, state.nick || DEFAULT_NICK, 800, 52, displayFont);
  ctx.fillText(state.nick || DEFAULT_NICK, width / 2, top + 175);
  const roomY = groundY + (isStory ? 250 : 215),
    roomRadius = isStory ? 195 : 170;
  ctx.strokeStyle = '#1f141b';
  ctx.lineWidth = 70;
  ctx.beginPath();
  ctx.moveTo(width / 2, groundY - 4);
  ctx.lineTo(width / 2, roomY);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(width / 2, roomY, 430, roomRadius, 0, 0, 7);
  ctx.fillStyle = '#1f141b';
  ctx.fill();
  const myFloor = floorOf(profit);
  if (myFloor > 2 && myFloor < 10) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#2f62b4';
    ctx.fillRect(0, roomY + roomRadius * 0.3, width, roomRadius);
    ctx.restore();
  }
  drawAnt(
    ctx,
    width / 2 - 10,
    roomY - 6,
    isStory ? 10 : 8.8,
    isLoss ? cssColor('--sign') : cssColor('--up'),
    {
      floor: myFloor,
      legPhase: 0.6,
      face: 1,
      queen: nest.ants.some(ant => ant.id === '#me' && ant.queen),
      crown: '#fff',
      pose: profit > 0 ? 'proud' : '',
    },
  );
  const bannerY = roomY + roomRadius + 40,
    bannerHeight = 150;
  ctx.fillStyle = cssColor('--sign');
  ctx.fillRect(60, bannerY, width - 120, bannerHeight);
  ctx.fillStyle = cssColor('--ink');
  ctx.textAlign = 'center';
  const food = FOODS[state.foodIndex];
  fitFont(ctx, $('conversion-title').textContent, width - 190, 88, displayFont);
  ctx.fillText($('conversion-title').textContent, width / 2, bannerY + bannerHeight / 2 + 3);

  // 아래쪽 환산표: 비싼 물건 둘을 먼저 잡고, 남는 칸을 자주 먹는 음식으로 채워 모두 여섯 개
  const candidates = FOODS.filter(item => item !== food && !isTooLittle(item, profit) && profit !== 0),
    bigFoods = candidates
      .filter(item => item.isBig)
      .sort((a, b) => b.price - a.price)
      .slice(0, 2),
    items = [
      ...candidates
        .filter(item => ['치킨', '소주', '국밥', '마라탕', '삼겹살'].includes(item.name))
        .slice(0, 6 - bigFoods.length),
      ...bigFoods,
    ],
    rows = Math.ceil(items.length / 2),
    listY = bannerY + bannerHeight + 30,
    rowHeight = rows ? Math.min(isStory ? 140 : 125, (height - (isStory ? 270 : 40) - listY) / rows) : 0,
    columnWidth = (width - 120 - 50) / 2;
  items.forEach((item, index) => {
    const left = 60 + (index % 2) * (columnWidth + 50),
      rowY = listY + Math.floor(index / 2) * rowHeight;
    ctx.fillStyle = cssColor('--line');
    ctx.fillRect(left, rowY + rowHeight - 2, columnWidth, 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = cssColor('--text');
    fitFont(ctx, formatAmount(item, profit), columnWidth * 0.5, 62, displayFont);
    const amountWidth = ctx.measureText(formatAmount(item, profit)).width;
    ctx.fillText(formatAmount(item, profit), left + columnWidth, rowY + rowHeight / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = cssColor('--soft');
    fitFont(ctx, item.name, columnWidth - amountWidth - 20, 40, bodyFont);
    ctx.fillText(item.name, left, rowY + rowHeight / 2);
  });
  return canvas;
}

/** 공유 버튼을 누르기 전에 미리 만들어 둔다. 누른 뒤에 만들면 브라우저가 공유 창을 막을 수 있다. */
async function prepareShareImages() {
  const run = ++shareImageRun;
  shareImages.k = shareImages.i = null;
  try {
    await Promise.all([
      document.fonts.load('40px "Do Hyeon"', '개미집'),
      document.fonts.load('30px "IBM Plex Sans KR"', '치킨'),
    ]);
  } catch {
    // 글꼴을 못 받으면 기본 글꼴로라도 그린다
  }
  for (const kind of ['k', 'i']) {
    const blob = await new Promise(resolve => drawPoster(kind === 'i').toBlob(resolve, 'image/png'));
    if (run !== shareImageRun) return;
    shareImages[kind] = blob;
  }
}

/** 앱에서만 쓸 수 있는 Capacitor 기능. 웹이면 null */
const nativePlugin = name =>
  (IS_APP && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name]) || null;

function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/** 평일 아침 7시 50분 알림을 켜고 끈다. */
async function toggleBell() {
  const notifications = nativePlugin('LocalNotifications');
  if (!notifications) return;
  // 요일은 일요일이 1이라 2~6이 월~금이다. 끌 때도 같은 번호로 찾으므로 바꾸면 안 된다
  const ids = [2, 3, 4, 5, 6].map(weekday => ({ id: 700 + weekday }));
  try {
    if (state.bell) {
      await notifications.cancel({ notifications: ids });
      state.bell = false;
    } else {
      const permission = await notifications.requestPermissions();
      if (permission.display !== 'granted') {
        $('bell-message').textContent = '휴대폰 설정에서 개미집 알림을 켜주세요.';
        return;
      }
      await notifications.schedule({
        notifications: ids.map((item, index) => ({
          id: item.id,
          title: '장국추천 나왔습니다',
          body: '오늘도 근거는 없습니다.',
          schedule: { on: { weekday: index + 2, hour: 7, minute: 50 }, allowWhileIdle: true },
        })),
      });
      state.bell = true;
    }
    save();
    $('bell-message').textContent = '';
    drawBell();
  } catch (error) {
    $('bell-message').textContent = '알림을 바꾸지 못했어요.';
  }
}

function drawBell() {
  $('bell-section').hidden = !nativePlugin('LocalNotifications');
  $('bell-button').textContent = state.bell ? '알림 끄기' : '알림 켜기';
}
$('bell-button').onclick = toggleBell;
setTimeout(drawBell, 0); // 뒤 파일까지 모두 실행된 다음에 그린다

/** 앱이면 휴대폰 공유 창, 웹이면 브라우저 공유 창을 연다. 둘 다 안 되면 이미지를 띄워 직접 저장하게 한다. */
async function share(kind) {
  const blob = shareImages[kind],
    message = $('share-message');
  if (!blob) {
    message.textContent = '이미지를 만드는 중이에요. 다시 눌러주세요.';
    return;
  }
  const files = [
    new File([blob], kind === 'i' ? 'gaemijip-story.png' : 'gaemijip.png', { type: 'image/png' }),
  ];
  const filesystem = nativePlugin('Filesystem'),
    sharePlugin = nativePlugin('Share');
  if (filesystem && sharePlugin) {
    try {
      const written = await filesystem.writeFile({
        path: files[0].name,
        data: await toBase64(blob),
        directory: 'CACHE',
      });
      await sharePlugin.share({ files: [written.uri] });
      message.textContent = '';
    } catch (error) {
      if (!/cancel/i.test((error && error.message) || ''))
        message.textContent = '공유하지 못했어요. 다시 눌러주세요.';
    }
    return;
  }
  let canShare = false;
  try {
    canShare = !!(navigator.canShare && navigator.canShare({ files }));
  } catch {
    // 확인하다 오류가 나는 브라우저는 공유가 안 되는 것으로 본다
  }
  if (canShare) {
    try {
      await navigator.share({ files });
      message.textContent = '';
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  if (shareImageUrl) URL.revokeObjectURL(shareImageUrl);
  shareImageUrl = URL.createObjectURL(blob);
  $('share-image').src = shareImageUrl;
  $('share-image').hidden = false;
  message.textContent =
    '이미지를 길게 눌러 저장한 다음 ' + (kind === 'i' ? '인스타 스토리' : '카카오톡') + '에 올려주세요.';
  message.scrollIntoView();
}
