// 지상 탈출(up)과 여왕 등극(queen) 축하 창

// 종류 → [제목, 설명, 버튼]
const CELEBRATIONS = {
  up: ['지상 탈출 성공', '햇빛이 눈부십니다. 다시는 내려가지 마세요.', '햇빛 쬐기'],
  queen: ['여왕개미 등극', '이 개미집에서 제일 많이 잃었습니다. 이제 모두가 엎드립니다.', '왕관 쓰기'],
};

let celebrationRun = 0; // 창을 닫거나 새로 열면 앞의 애니메이션을 멈추려고 센다

/** time초일 때의 장면. 처음 1.1초 동안 개미가 땅 위로 올라오거나 왕관이 내려온다. */
function drawCelebration(kind, time) {
  const canvas = $('celebration-canvas'),
    width = canvas.clientWidth,
    height = 230,
    ratio = Math.min(devicePixelRatio || 1, 2);
  if (!width) return;
  if (canvas.width !== Math.round(width * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = height * ratio;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const centerX = width / 2,
    progress = Math.min(1, time / 1.1),
    eased = 1 - (1 - progress) ** 3;
  if (kind === 'up') {
    ctx.fillStyle = '#bfe0f0';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffd43b';
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.translate(width - 60, 52);
      ctx.rotate((i * Math.PI) / 6 + time * 0.5);
      ctx.fillRect(-2, 32, 4, 14);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(width - 60, 52, 26, 0, 7);
    ctx.fill();
    drawAnt(ctx, centerX, 168 + (1 - eased) * 70, 3.4, '#b91519', {
      floor: 0,
      legPhase: time * 9,
      time,
      face: 1,
    });
    ctx.fillStyle = SOIL_COLORS[1];
    ctx.fillRect(0, 206, width, height);
    ctx.fillStyle = '#6f9f45';
    ctx.fillRect(0, 200, width, 8);
  } else {
    ctx.fillStyle = '#641608';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#8f2f28';
    ctx.beginPath();
    ctx.ellipse(centerX, 236, width * 0.48, 130, 0, 0, 7);
    ctx.fill();
    [-1, 1].forEach(side =>
      drawAnt(ctx, centerX + side * width * 0.36, 196, 1.5, '#f8eef4', {
        floor: 500,
        face: -side,
        pose: progress >= 1 ? 'bow' : '',
        time,
        legPhase: 1,
      }),
    );
    const scale = 2.9;
    drawAnt(ctx, centerX, 150, scale, '#ffd43b', {
      queen: progress >= 1,
      crown: '#fff',
      time,
      legPhase: time * 4,
      face: 1,
    });
    if (progress < 1) {
      ctx.save();
      ctx.translate(centerX, 150 - (1 - eased) * 110);
      ctx.scale(scale * 1.3, scale * 1.3);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      [
        [5, -6],
        [4, -15],
        [8.5, -10],
        [12, -17],
        [15.5, -10],
        [20, -15],
        [19, -6],
      ].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 색종이
  for (let i = 0; i < 34; i++) {
    const spread = noise(i + 3),
      fallSeed = noise(i + 50),
      y = ((fallSeed * height + time * (55 + spread * 70)) % (height + 30)) - 15;
    ctx.save();
    ctx.translate(spread * width + Math.sin(time * 2 + i) * 8, y);
    ctx.rotate(time * 3 + i);
    ctx.fillStyle = ['#ffd43b', '#d8343a', '#fff', '#6f9f45'][i % 4];
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

function celebrate(kind) {
  $('celebration-title').textContent = CELEBRATIONS[kind][0];
  $('celebration-text').textContent = CELEBRATIONS[kind][1];
  $('celebration-close').textContent = CELEBRATIONS[kind][2];
  $('celebration-dialog').showModal();
  const run = ++celebrationRun,
    startedAt = performance.now();
  if (reducedMotion.matches) {
    drawCelebration(kind, 2);
    return;
  }
  (function frame(now) {
    if (run !== celebrationRun || !$('celebration-dialog').open) return;
    drawCelebration(kind, Math.max(0, (now - startedAt) / 1000));
    requestAnimationFrame(frame);
  })(startedAt);
}
$('celebration-close').onclick = () => $('celebration-dialog').close();
$('celebration-dialog').addEventListener('close', () => {
  celebrationRun++;
  setTimeout(checkCelebration, 250);
});

/**
 * 지난번 상태와 견줘 땅 위로 나왔거나 여왕이 됐으면 축하 창을 띄운다.
 * 둘이 겹치면 하나씩 보여 주려고, 이번에 띄우는 것만 확인한 것으로 저장한다.
 */
function checkCelebration() {
  if (
    !state.done ||
    currentAudience ||
    $('nest').hidden ||
    document.querySelector('dialog[open]') ||
    !hasRecord()
  )
    return;
  const profit = calcProfit(),
    side = profit < 0 ? 'down' : profit > 0 ? 'up' : state.lastSide || 'down',
    isRankKnown = !API_URL || (!!remote && !remoteError),
    isQueen = isRankKnown ? findQueen(profit) === '#me' : !!state.wasQueen;
  let kind = '';
  if (state.lastSide === 'down' && side === 'up') kind = 'up';
  else if (isRankKnown && state.wasQueen === false && isQueen) kind = 'queen';
  if (kind === 'up' || !kind) state.lastSide = side;
  if (isRankKnown && (kind === 'queen' || !kind)) state.wasQueen = isQueen;
  save();
  if (kind) celebrate(kind);
}
