// 개미, 옷, 흙 그리기.
// 캔버스 원호의 끝 각도 7은 2π(약 6.28)보다 커서 한 바퀴를 다 그린다는 뜻이다

/** 층 → 흙과 옷의 단계(0~8). 얕은 층은 한 층마다, 깊어질수록 넓은 구간마다 바뀐다. */
function soilStage(floor) {
  return floor === 0 ? 0 : floor < 5 ? floor : floor < 10 ? 5 : floor < 50 ? 6 : floor < 500 ? 7 : 8;
}

const SOIL_COLORS = [
  '#6b4a31',
  '#6b4a31',
  '#54452d',
  '#3a4750',
  '#3b3644',
  '#1f3547',
  '#5b472e',
  '#3f1812',
  '#641608',
];

/** 0~1 사이 값. 난수와 달리 같은 seed면 늘 같아서 다시 그려도 흙 무늬가 바뀌지 않는다. */
function noise(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** 한 층 높이만큼 흙 무늬를 흩뿌린다. 단계별로 돌·곰팡이·물방울·금·물결·화석·용암이 나온다. */
function drawSoil(ctx, width, top, height, floor) {
  const stage = Math.max(1, soilStage(floor));
  for (let i = 0; i < 13; i++) {
    const seed = floor * 31 + i * 7,
      x = noise(seed) * width,
      y = top + noise(seed + 1) * height,
      size = noise(seed + 2);
    ctx.lineWidth = 1.5;
    if (stage === 1) {
      ctx.fillStyle = size > 0.5 ? '#8a6748' : '#4d3421';
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + size * 5, 1.5 + size * 3, size * 3, 0, 7);
      ctx.fill();
      if (i < 3) {
        ctx.strokeStyle = '#a8865f';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 8, y + 12, x - 4 + size * 12, y + 26);
        ctx.stroke();
      }
    } else if (stage === 2) {
      ctx.fillStyle = i % 2 ? '#5f8f4c' : '#3f3421';
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + size * 3.5, 0, 7);
      ctx.fill();
      if (i < 4) {
        ctx.fillStyle = '#7bb065';
        ctx.beginPath();
        ctx.arc(x + 6, y + 3, 2, 0, 7);
        ctx.fill();
      }
    } else if (stage === 3) {
      ctx.fillStyle = '#6f93ab';
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.quadraticCurveTo(x + 5, y + 1, x, y + 4);
      ctx.quadraticCurveTo(x - 5, y + 1, x, y - 6);
      ctx.fill();
      if (i < 4) {
        ctx.strokeStyle = '#2c3840';
        ctx.beginPath();
        ctx.moveTo(x, y + 14);
        ctx.lineTo(x + 40 + size * 40, y + 16);
        ctx.stroke();
      }
    } else if (stage === 4) {
      ctx.strokeStyle = size > 0.5 ? '#57505f' : '#28242f';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 9, y + 5);
      ctx.lineTo(x + 6, y + 14);
      ctx.lineTo(x + 17, y + 20);
      ctx.stroke();
    } else if (stage === 5) {
      ctx.strokeStyle = '#4f86a8';
      ctx.beginPath();
      if (i % 2) {
        ctx.arc(x, y, 2 + size * 5, 0, 7);
      } else {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 10, y - 6, x + 20, y);
        ctx.quadraticCurveTo(x + 30, y + 6, x + 40, y);
      }
      ctx.stroke();
    } else if (stage === 6) {
      ctx.strokeStyle = '#d9c7a0';
      if (i === 0) {
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let angle = 0; angle < 14; angle += 0.3) {
          const radius = 1 + angle * 1.1;
          ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        }
        ctx.stroke();
      } else if (i === 1) {
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 24, y + 7);
        ctx.stroke();
        ctx.fillStyle = '#d9c7a0';
        [
          [0, -3],
          [-2, 3],
          [24, 4],
          [23, 10],
        ].forEach(([dx, dy]) => {
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, 3.6, 0, 7);
          ctx.fill();
        });
      } else {
        ctx.fillStyle = size > 0.5 ? '#79603f' : '#423220';
        ctx.fillRect(x, y, 10 + size * 24, 2.5);
      }
    } else {
      ctx.strokeStyle = stage === 7 ? '#c2401c' : '#ff9a2e';
      ctx.lineWidth = stage === 7 ? 2 : 2.5;
      if (i < (stage === 7 ? 5 : 7)) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 14, y + 9);
        ctx.lineTo(x + 8, y + 20);
        ctx.lineTo(x + 26, y + 32);
        ctx.stroke();
      } else {
        ctx.fillStyle = stage === 7 ? '#57241a' : '#ffd43b';
        ctx.beginPath();
        ctx.arc(x, y, 1 + size * 3, 0, 7);
        ctx.fill();
      }
    }
  }
}

/** 깊이 물릴수록 망가지는 옷차림. drawAnt가 좌표를 개미 기준으로 옮긴 뒤 부른다. */
function drawOutfit(ctx, floor, time) {
  const BLACK = '#20151c',
    WHITE = '#fff',
    RED = '#d8343a',
    stage = soilStage(floor),
    oval = (color, x, y, rx, ry, rotation = 0) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rotation, 0, 7);
      ctx.fill();
    },
    polygon = (color, ...points) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
    },
    line = (color, width, ...points) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };

  // 선글라스·금목걸이
  if (stage === 0) {
    polygon(BLACK, [9, -3], [14, -3], [13.5, 0], [10, 0]);
    polygon(BLACK, [15, -3], [19, -3], [18.5, 0], [15.5, 0]);
    line(BLACK, 1, [8, -3], [19, -3]);
    ctx.strokeStyle = '#ffb800';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(4, 1, 4.5, 0.3, 2.9);
    ctx.stroke();
  }

  // 멀쩡한 넥타이
  if (stage === 1) {
    polygon(WHITE, [3, -3], [8, -1], [7, 4], [3, 4]);
    polygon(RED, [5, 0], [7.5, 0], [7.5, 8], [6, 10], [4.5, 8]);
  }

  // 비뚤어진 넥타이·곰팡이
  if (stage === 2) {
    ctx.save();
    ctx.rotate(0.35);
    polygon(RED, [4, -1], [7, -1], [8, 7], [6, 9], [4, 7]);
    ctx.restore();
    [
      [-15, -2],
      [-9, 1],
      [-12, 3],
    ].forEach(([x, y]) => oval('#5fae52', x, y, 1.7, 1.4));
  }

  // 스노클
  if (stage === 3) {
    ctx.strokeStyle = '#1aa5c9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8, 1);
    ctx.quadraticCurveTo(4, -4, 6, -14);
    ctx.stroke();
    oval('#1aa5c9', 14.5, -1, 4.4, 3.3);
    oval('#d9f6ff', 14.5, -1, 3, 2);
  }

  // 산소통
  if (stage === 4) {
    oval('#3c7d5a', -8, -8, 8, 3.2);
    oval('#24503a', -15, -8, 1.6, 2.6);
    oval('#3c7d5a', 17, 2, 3, 3);
    line('#24503a', 1.4, [0, -8], [8, -8], [15, 2]);
  }

  // 구명튜브
  if (stage === 5) {
    ctx.strokeStyle = RED;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-4, 1, 9, 7, 0, 0, 7);
    ctx.stroke();
    ctx.strokeStyle = WHITE;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.ellipse(-4, 1, 9, 7, 0, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 안전모·누더기
  if (stage === 6) {
    polygon('#ff9d2e', [6, -3], [6.5, -7], [10, -10], [15, -10], [18.5, -7], [19, -3]);
    oval('#fff6b0', 17.5, -6.5, 2, 2);
    polygon('#6b4a2c', [-17, 2], [-8, 4], [-8, 9], [-10, 6], [-12, 10], [-14, 6], [-16, 9]);
  }

  // 붕대·그을음·연기
  if (stage === 7) {
    line(WHITE, 2.4, [7, -4], [18, 0]);
    line(WHITE, 2.4, [7, 0], [17, 4]);
    line(WHITE, 2.4, [-16, -5], [-9, 5]);
    oval(BLACK, -13, 4, 2.4, 1.5);
    oval(BLACK, 2, -2, 1.8, 1.3);
    oval('#8a8088', -8, -12 - ((time * 4) % 4), 2, 1.6);
    oval('#8a8088', -5, -17 - ((time * 4) % 4), 1.5, 1.2);
  }

  // 누더기 망토·불꽃
  if (stage === 8) {
    polygon(
      '#4a3543',
      [5, -6],
      [-2, -7],
      [-22, 3],
      [-20, 9],
      [-17, 6],
      [-14, 11],
      [-11, 6],
      [-8, 10],
      [-3, 4],
    );
    line(WHITE, 2.2, [8, -4], [18, 0]);
    oval(BLACK, 14, -1.5, 1.3, 1.6);
    oval(BLACK, 17, -1, 1, 1.4);
    const flicker = Math.sin(time * 9) * 1.2;
    polygon(
      '#ff6a1f',
      [-19, -4],
      [-16 + flicker, -16],
      [-13, -9],
      [-10 - flicker, -19],
      [-7, -8],
      [-4 + flicker, -13],
      [-3, -4],
    );
    polygon('#ffd43b', [-15, -5], [-13, -10], [-10 + flicker, -13], [-7, -5]);
  }
}

// 휴대폰의 동작 줄이기 설정
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * @param {object} options
 *   floor: 층(옷차림), face: 1 오른쪽·-1 왼쪽, legPhase: 다리 흔들림, time: 초,
 *   pose: 'proud' 으스댐·'cowed' 움츠림·'bow' 절, queen: 여왕 여부, crown: 왕관 색
 */
function drawAnt(ctx, px, py, scale, color, options = {}) {
  const pose = options.pose || '',
    isQueen = options.queen,
    legPhase = options.legPhase || 0,
    time = options.time || 0;
  scale *= (isQueen ? 1.3 : 1) * (pose === 'proud' ? 1.28 : pose === 'cowed' ? 0.78 : 1);
  ctx.save();
  ctx.translate(
    px + (pose === 'cowed' ? Math.sin(time * 38) * 1.3 : 0),
    py + (pose === 'cowed' ? 5 : pose === 'proud' ? -2 : 0),
  );
  ctx.scale((options.face || 1) * scale, scale);
  if (pose === 'bow') {
    ctx.translate(0, 9);
    ctx.scale(1.12, 0.5);
  }
  ctx.rotate(pose === 'proud' ? -0.3 : pose === 'cowed' ? 0.22 : 0);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  // 날개는 여왕만
  if (isQueen) {
    ctx.globalAlpha = 0.38;
    [
      [-9, -9, -0.5],
      [-3, -10, -0.15],
    ].forEach(([x, y, rotation]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, 12, 4.5, rotation, 0, 7);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  // 배, 허리, 머리 [x, 가로, 세로]
  (isQueen
    ? [
        [-16, 12, 9],
        [0, 5, 4.5],
        [12, 7, 6],
      ]
    : [
        [-12, 8, 6.4],
        [0, 5, 4],
        [12, 7, 5.6],
      ]
  ).forEach(([x, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, 0, rx, ry, 0, 0, 7);
    ctx.fill();
  });
  ctx.beginPath();
  // 다리 세 쌍과 더듬이
  [-6, 0, 6].forEach((x, i) => {
    const swing = Math.sin(legPhase + i * 2.1) * 3.5;
    ctx.moveTo(x, 3);
    ctx.lineTo(x * 1.6 + swing, 12);
  });
  if (pose === 'cowed' || pose === 'bow') {
    ctx.moveTo(15, -4);
    ctx.quadraticCurveTo(22, -5, 23, 4);
    ctx.moveTo(12, -5);
    ctx.quadraticCurveTo(17, -9, 19, 0);
  } else {
    ctx.moveTo(14, -5);
    ctx.lineTo(21, -14);
    ctx.moveTo(11, -5);
    ctx.lineTo(13, -15);
  }
  ctx.stroke();
  if (options.floor !== undefined && !isQueen) drawOutfit(ctx, options.floor, time);
  if (isQueen) {
    ctx.fillStyle = options.crown;
    ctx.beginPath();
    ctx.moveTo(5, -6);
    ctx.lineTo(4, -15);
    ctx.lineTo(8.5, -10);
    ctx.lineTo(12, -17);
    ctx.lineTo(15.5, -10);
    ctx.lineTo(20, -15);
    ctx.lineTo(19, -6);
    ctx.closePath();
    ctx.fill();
  }
  if (pose === 'cowed') {
    ctx.fillStyle = '#8fd0ff';
    ctx.beginPath();
    ctx.ellipse(3, -11 + ((time * 9) % 5), 1.8, 3, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
