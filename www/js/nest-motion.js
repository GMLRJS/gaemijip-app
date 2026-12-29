// 개미 움직임과 매 프레임 그리기

/** 별명마다 늘 같은 숫자를 준다. 다시 그려도 개미의 속도와 자리가 유지된다. */
function hashText(text) {
  let hash = 7;
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash;
}

/** 가장 많이 잃은 개미의 id. 내가 여왕이면 #me, 아무도 없으면 null */
function findQueen(profit) {
  const ants = visibleAnts();
  if (state.join && hasRecord() && profit < 0 && myRankValue(profit) !== null)
    ants.push({ id: '#me', rank: myRankValue(profit) });
  return ants.length ? ants.reduce((best, ant) => (ant.rank < best.rank ? ant : best)).id : null;
}

/** 마주친 두 개미: 더 많이 잃은 쪽이 으스대고 덜 잃은 쪽이 움츠린다. 같으면 그냥 멈춰 선다. */
function faceOff(a, b) {
  const isTie = a.rank === b.rank,
    bigLoser = a.rank < b.rank ? a : b,
    smallLoser = bigLoser === a ? b : a;
  [
    [bigLoser, 'proud'],
    [smallLoser, 'cowed'],
  ].forEach(([ant, pose]) => {
    ant.pose = isTie ? '' : pose;
    ant.holdTime = 2;
    ant.cooldown = 7;
    ant.mate = ant === a ? b : a;
  });
  a.face = b.offset >= a.offset ? 1 : -1;
  b.face = -a.face;
}

/** dt초만큼 움직인다. 방 끝에서 돌아서고, 같은 층에서 가까워지면 마주친다. */
function moveAnts(scene, dt) {
  scene.ants.forEach(ant => {
    ant.cooldown = Math.max(0, ant.cooldown - dt);
    ant.time += dt;
    if (ant.inAudience) return;
    if (ant.holdTime > 0) {
      ant.holdTime -= dt;
      if (ant.holdTime <= 0) {
        if (ant.pose === 'cowed') {
          ant.face = ant.mate && ant.offset < ant.mate.offset ? -1 : 1;
          ant.runTime = 1.6; // 움츠렸던 개미는 잠깐 빠르게 달아난다
        } else if (ant.pose !== 'proud') ant.face = -ant.face;
        ant.pose = ant.say = '';
        ant.mate = null;
      }
      return;
    }
    ant.runTime = Math.max(0, ant.runTime - dt);
    const speed = ant.speed * (ant.runTime > 0 ? 2.6 : 1);
    ant.offset += ant.face * speed * dt;
    ant.legPhase += dt * speed * 0.55;
    if (ant.offset > ant.range) {
      ant.offset = ant.range;
      ant.face = -1;
    }
    if (ant.offset < -ant.range) {
      ant.offset = -ant.range;
      ant.face = 1;
    }
  });
  for (let i = 0; i < scene.ants.length; i++)
    for (let j = i + 1; j < scene.ants.length; j++) {
      const a = scene.ants[i],
        b = scene.ants[j];
      if (
        a.floor &&
        a.floor === b.floor &&
        a.rank !== null &&
        b.rank !== null &&
        !a.inAudience &&
        !b.inAudience &&
        a.holdTime <= 0 &&
        b.holdTime <= 0 &&
        !a.cooldown &&
        !b.cooldown &&
        Math.abs(a.offset - b.offset) < 40
      )
        faceOff(a, b);
    }
}

/**
 * 개미와 말풍선만 그린다. 흙과 방은 뒤 캔버스에 한 번만 그려 두고 이 캔버스만 매번 지운다.
 * 개미집은 아주 길어질 수 있어, drawAll이 아니면 화면에 보이는 높이만 그린다.
 */
function drawAnts(drawAll) {
  const canvas = $('ant-canvas'),
    ctx = canvas.getContext('2d'),
    { width, height, ratio } = nest,
    top = canvas.getBoundingClientRect().top,
    viewTop = drawAll ? 0 : Math.max(0, -top - 90),
    viewBottom = drawAll ? height : Math.min(height, innerHeight - top + 90);
  if (viewBottom <= viewTop) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, viewTop - 130, width, viewBottom - viewTop + 260);
  const visible = nest.ants.filter(ant => (ant.y >= viewTop && ant.y <= viewBottom) || ant.id === '#me');
  visible.forEach(ant => {
    const x = ant.cx + ant.offset,
      options = {
        floor: ant.floor,
        face: ant.face,
        legPhase: ant.legPhase,
        pose: ant.pose,
        time: ant.time,
        queen: ant.queen,
        crown: ant.id === '#me' ? '#fff' : '#ffd43b',
      };
    drawAnt(ctx, x, ant.y, ant.scale, ant.color, options);
    if (ant.id === '#me') {
      // 내 개미는 누를 수 있어야 해서 투명한 버튼과 이름표가 따라다닌다
      const button = $('my-ant');
      button.style.left = x + 'px';
      button.style.top = ant.y + 'px';
      const label = ant.say || (state.nick || DEFAULT_NICK) + ' (나)' + (ant.queen ? ' 여왕' : '');
      if ($('my-ant-label').textContent !== label) $('my-ant-label').textContent = label;
      // 이름표가 화면 밖으로 나가지 않게 안쪽으로 민다
      const halfWidth = $('my-ant-label').offsetWidth / 2;
      $('my-ant-label').style.left =
        `calc(50% + ${Math.max(0, halfWidth + 6 - x) - Math.max(0, x + halfWidth + 6 - width)}px)`;
    } else if (!ant.say) {
      ctx.font = '12px ' + nest.bodyFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ant.floor ? '#f8eef4' : '#20151c';
      ctx.fillText(
        ant.queen ? '여왕 ' + ant.id : ant.id,
        x,
        ant.floor ? ant.y + (ant.queen ? 32 : ant.lane ? -22 : 21) : ant.y - 25,
      );
    }
  });
  visible
    .filter(ant => ant.say && ant.id !== '#me')
    .forEach(ant => {
      ctx.font = '13px ' + nest.bodyFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const boxWidth = ctx.measureText(ant.say).width + 16,
        x = Math.min(width - boxWidth / 2 - 4, Math.max(boxWidth / 2 + 4, ant.cx + ant.offset)),
        isAbove = ant.sayAbove || (ant.pose === 'proud' && !(ant.mate && ant.mate.id === '#me')),
        y = ant.y + (ant.sayAbove ? -70 : isAbove ? -36 : 34);
      ctx.fillStyle = ant.pose === 'proud' ? '#ffd43b' : '#fff';
      ctx.fillRect(x - boxWidth / 2, y - 12, boxWidth, 24);
      ctx.fillStyle = '#20151c';
      ctx.fillText(ant.say, x, y);
    });
}

/** 약 30fps로 돌고, 개미집이 보이지 않으면 쉰다. 동작 줄이기 설정이면 알현할 때만 움직인다. */
function tick(now) {
  const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
  if (now - lastFrameAt > 30) {
    lastFrameAt = now;
    if (
      state.done &&
      !$('nest').hidden &&
      !document.querySelector('dialog[open]') &&
      !document.hidden &&
      (!reducedMotion.matches || currentAudience)
    ) {
      if (!reducedMotion.matches) moveAnts(nest, dt);
      if (currentAudience) stepAudience(dt);
      drawAnts();
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

$('audience-button').onclick = $('audience-shortcut').onclick = startAudience;

function goHome(event) {
  event.preventDefault();
  if (!state.done) return;
  endAudience();
  if (location.hash === '#nest') route();
  else location.hash = 'nest';
  scrollTo(0, 0);
}
$('home-link').onclick = goHome;
document.querySelector('nav a[href="#nest"]').onclick = goHome;
