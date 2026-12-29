// 개미집 단면 그리기

/**
 * 하늘, 흙, 방을 그리고 방마다 개미를 놓는다. 맨 아래는 늘 가장 많이 잃은 여왕의 방이다.
 * @param {number} myFloor 내 층. 0이면 땅 위
 * @param {number} profit 내 손익
 */
function drawNest(myFloor, profit) {
  const canvas = $('nest-canvas'),
    width = canvas.clientWidth;
  if (!width) return;
  endAudience();
  const queenId = findQueen(profit),
    ants = visibleAnts(),
    queenFloor =
      queenId === null
        ? Math.max(13, myFloor + 1)
        : queenId === '#me'
          ? myFloor
          : ants.find(ant => ant.id === queenId).floor;

  // 그릴 층 고르기: 1~12층, 개미가 있는 층, 내 위아래 두 층. 여왕보다 깊은 층은 내 층만 남긴다
  const floors = new Set(ants.map(ant => ant.floor));
  for (let i = 1; i <= 12; i++) floors.add(i);
  if (myFloor)
    for (let i = Math.max(1, myFloor - 2); i <= myFloor + (myFloor >= queenFloor ? 0 : 2); i++) floors.add(i);
  floors.delete(queenFloor);
  [...floors].forEach(floor => {
    if (floor > queenFloor && floor !== myFloor) floors.delete(floor);
  });

  // 위에서부터 그릴 순서. 음수 -n은 '아무도 없는 n개 층'을 한 줄로 줄인 자리다
  const levels = [];
  [...floors]
    .sort((a, b) => a - b)
    .forEach((floor, i, sorted) => {
      if (i && floor - sorted[i - 1] > 1) levels.push(-(floor - sorted[i - 1] - 1));
      levels.push(floor);
    });
  const lastFloor = levels.filter(floor => floor > 0).pop() || 0;
  if (queenFloor - lastFloor > 1) levels.push(-(queenFloor - lastFloor - 1));
  levels.push(queenFloor);

  const groundY = 104,
    moundHeight = 30,
    floorHeight = 100,
    height = groundY + levels.length * floorHeight + 200,
    queenY = groundY + (levels.length - 1) * floorHeight + 140,
    ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.style.height = height + 'px';
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const cssColor = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    centerX = width / 2,
    reach = width / 2 - 18;
  ctx.textBaseline = 'middle';

  // 줄인 자리에는 바로 아래 층의 흙 색을 쓴다
  const nearestFloors = levels.map((floor, i) =>
    floor > 0 ? floor : levels.slice(i).find(below => below > 0),
  );
  $('nest-field').style.setProperty(
    '--soilbg',
    'linear-gradient(' +
      [
        SOIL_COLORS[1] + ' 0',
        ...nearestFloors.map(
          (floor, i) => SOIL_COLORS[Math.max(1, soilStage(floor))] + ' ' + (i * floorHeight + 50) + 'px',
        ),
      ].join(',') +
      ')',
  );

  // 입구 둔덕
  ctx.fillStyle = SOIL_COLORS[1];
  ctx.beginPath();
  ctx.moveTo(centerX - 90, groundY + 7);
  ctx.quadraticCurveTo(centerX - 30, groundY - moundHeight, centerX, groundY - moundHeight);
  ctx.quadraticCurveTo(centerX + 30, groundY - moundHeight, centerX + 90, groundY + 7);
  ctx.fill();
  ctx.strokeStyle = '#6f9f45';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(centerX - 94, groundY + 3);
  ctx.quadraticCurveTo(centerX - 30, groundY - moundHeight + 3, centerX, groundY - moundHeight);
  ctx.quadraticCurveTo(centerX + 30, groundY - moundHeight + 3, centerX + 94, groundY + 3);
  ctx.stroke();
  nearestFloors.forEach((floor, i) => {
    const isLast = i === levels.length - 1;
    drawSoil(ctx, width, groundY + i * floorHeight + 12, floorHeight, floor);
    if (isLast) drawSoil(ctx, width, groundY + i * floorHeight + 120, 130, floor + 1);
  });

  // 위에서 아래로 살짝 구불거리는 굴
  const tunnelX = y => centerX + Math.sin((y - groundY) / 95) * 14;
  ctx.strokeStyle = '#1f141b';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(centerX, groundY - moundHeight + 14);
  for (let y = groundY; y <= queenY - 60; y += 8) ctx.lineTo(tunnelX(y), y);
  ctx.stroke();

  const previous = new Map(nest.ants.map(ant => [ant.id, ant])),
    placed = [];

  /**
   * 개미를 방에 놓는다. 같은 층에 있던 개미는 자리와 방향을 이어받아, 다시 그려도 튀지 않는다.
   * range: 방 가운데에서 좌우로 움직일 수 있는 거리, lane: 이름을 위(1)·아래(0) 어디에 쓸지, extra: 기본값을 덮을 속성
   */
  const place = (id, floor, rank, cx, y, range, lane, extra) => {
    const before = previous.get(id),
      hash = hashText(id);
    placed.push(
      Object.assign(
        {
          id,
          floor,
          rank,
          cx,
          y,
          range,
          lane: lane % 2,
          color: floor ? '#f8eef4' : '#20151c',
          scale: 0.75,
          speed: 11 + (hash % 9),
          offset: Math.max(-range, Math.min(range, ((hash % 100) / 50 - 1) * range)),
          face: hash % 2 ? 1 : -1,
          legPhase: 0,
          time: 0,
          holdTime: 0,
          cooldown: 1.5,
          runTime: 0,
          pose: '',
          say: '',
          mate: null,
          queen: false,
        },
        before && before.floor === floor
          ? {
              offset: Math.max(-range, Math.min(range, before.offset)),
              face: before.face,
              legPhase: before.legPhase,
              time: before.time,
              cooldown: before.cooldown,
            }
          : {},
        extra,
      ),
    );
  };

  // 땅 위: 지상으로 나간 개미 둘과, 손실이 없으면 나
  escapedNicks()
    .slice(0, 2)
    .forEach((nick, i) =>
      place(nick, 0, 0, i ? width * 0.82 : width * 0.17, groundY - 11, width * 0.07, 0, {}),
    );
  if (!myFloor)
    place('#me', 0, 0, centerX, groundY - moundHeight - 14, 0, 0, { scale: 1.25, color: cssColor('--up') });

  let side = -1; // 방을 굴의 왼쪽(-1)과 오른쪽(1)에 번갈아 둔다
  levels.forEach((floor, i) => {
    const roomY = groundY + i * floorHeight + 62;

    // 아무도 없는 층
    if (floor < 0) {
      ctx.font = '14px ' + cssColor('--body');
      const text = formatNumber(-floor) + '개 층 아무도 없음',
        textWidth = ctx.measureText(text).width + 28;
      ctx.fillStyle = cssColor('--soft');
      ctx.fillRect(centerX - textWidth / 2, roomY - 17, textWidth, 34);
      ctx.fillStyle = cssColor('--ink');
      ctx.font = '14px ' + cssColor('--body');
      ctx.textAlign = 'center';
      ctx.fillText(text, centerX, roomY);
      return;
    }

    // 여왕의 방
    if (i === levels.length - 1) {
      const queenWidth = width - 32,
        queenHeight = 190,
        y = queenY - queenHeight / 2;
      ctx.beginPath();
      ctx.moveTo(tunnelX(queenY - 70) - 16, y - 50);
      ctx.lineTo(tunnelX(queenY - 70) + 16, y - 50);
      ctx.lineTo(centerX + 60, y + 12);
      ctx.lineTo(centerX - 60, y + 12);
      ctx.closePath();
      ctx.fillStyle = '#1f141b';
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(16, y, queenWidth, queenHeight, [70, 70, 46, 46]);
      ctx.fillStyle = '#8f2f28';
      ctx.fill();
      ctx.strokeStyle = cssColor('--sign');
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#6d1f1f';
      ctx.fillRect(centerX - queenWidth * 0.36, queenY + 42, queenWidth * 0.72, 16);
      ctx.font = '20px ' + cssColor('--display');
      ctx.textAlign = 'center';
      ctx.fillStyle = cssColor('--sign');
      ctx.fillText(queenId === null ? '여왕의 방 · 비어 있음' : '여왕의 방', centerX, y + 24);
      ants
        .filter(ant => ant.floor === floor && ant.id !== queenId)
        .slice(0, floor === myFloor && queenId !== '#me' ? 1 : 2)
        .forEach((ant, lane) =>
          place(ant.id, floor, ant.rank, centerX, queenY + 20, queenWidth * 0.4, lane, {}),
        );
      if (floor === myFloor && queenId !== '#me')
        place('#me', floor, myRankValue(profit), centerX, queenY + 20, queenWidth * 0.38, 0, {
          scale: 1.05,
          color: cssColor('--sign'),
        });
      if (queenId !== null)
        place(
          queenId,
          floor,
          queenId === '#me' ? myRankValue(profit) : ants.find(ant => ant.id === queenId).rank,
          centerX,
          queenY + 8,
          queenWidth * 0.22,
          0,
          {
            queen: true,
            scale: 1.5,
            color: queenId === '#me' ? cssColor('--sign') : '#f8eef4',
            speed: 8,
          },
        );
      $('audience-button').disabled = $('audience-shortcut').disabled = queenId === null;
      $('audience-button').style.top = queenY + queenHeight / 2 + 14 + 'px';
      return;
    }

    // 보통 방
    const roomSide = side;
    side = -side;
    const roomX = centerX + roomSide * reach * 0.5,
      roommates = ants.filter(ant => ant.floor === floor && ant.id !== queenId).slice(0, 2),
      headcount = roommates.length + (floor === myFloor),
      rx = reach * (headcount > 1 ? 0.43 : 0.34 + ((floor * 7) % 5) * 0.012),
      ry = headcount ? 36 : 25 + ((floor * 3) % 4) * 2;
    ctx.strokeStyle = '#1f141b';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(tunnelX(roomY - 18), roomY - 18);
    ctx.lineTo(roomX, roomY);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(roomX, roomY, rx, ry, 0, 0, 7);
    ctx.fillStyle = floor < 10 ? '#1f141b' : floor < 50 ? '#2c2013' : floor < 500 ? '#1f0b08' : '#2a0703';
    ctx.fill();
    // 3층(침수)부터 9층까지는 물이 차 있다
    if (floor > 2 && floor < 10) {
      ctx.clip();
      ctx.fillStyle = '#2f62b4';
      ctx.fillRect(0, roomY + (floor === 3 ? 6 : floor === 4 ? -4 : -40), width, 90);
    }
    ctx.restore();

    roommates.forEach((ant, lane) => place(ant.id, floor, ant.rank, roomX, roomY - 2, rx - 26, lane, {}));
    if (floor === myFloor)
      place('#me', floor, myRankValue(profit), roomX, roomY - 2, rx - 32, 0, {
        scale: 1.05,
        color: cssColor('--sign'),
        queen: queenId === '#me',
      });
  });

  const antCanvas = $('ant-canvas');
  antCanvas.style.width = width + 'px';
  antCanvas.style.height = height + 'px';
  antCanvas.width = width * ratio;
  antCanvas.height = height * ratio;
  nest = { ants: placed, width, height, ratio, queenY, bodyFont: cssColor('--body') };
  $('my-ant').classList.toggle('top', !myFloor);
  drawAnts(true);
}
