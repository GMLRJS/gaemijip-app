// 여왕 알현: 내 개미가 여왕 앞에 가서 절하고 한마디 한다. 내가 여왕이면 다른 개미가 찾아온다

const GREETINGS = [
  '마마, 문안드리옵니다',
  '소인도 물렸사옵니다',
  '오늘도 파란불이옵니다',
  '물타기를 윤허하소서',
  '존버하고 있사옵니다',
  '치킨을 끊었사옵니다',
  '마마의 깊이에 감탄하옵니다',
  '소인의 손실은 귀엽사옵니다',
  '언제쯤 오르겠사옵니까',
  '익절이란 무엇이옵니까',
];

let lastGreeting = '';

/** 바로 전에 한 말은 피해서 고른다. */
function nextGreeting() {
  const candidates = GREETINGS.filter(line => line !== lastGreeting);
  return (lastGreeting = candidates[Math.floor(Math.random() * candidates.length)]);
}

/**
 * 진행 중인 알현. 없으면 null
 * visitor·queen: 개미, home: 방문한 개미의 원래 자리, lineIndex: 다음 대사 번호(걸어가는 중이면 -1)
 */
let currentAudience = null;

function endAudience() {
  if (!currentAudience) return;
  const { visitor, queen, home } = currentAudience;
  currentAudience = null;
  Object.assign(visitor, home, { inAudience: false, pose: '', say: '', cooldown: 2 });
  Object.assign(queen, { inAudience: false, say: '', sayAbove: false, pose: '', cooldown: 2 });
  $('audience-button').disabled = $('audience-shortcut').disabled = false;
  $('audience-line').textContent = '';
}

function startAudience() {
  if (currentAudience) return;
  const queen = nest.ants.find(ant => ant.queen);
  if (!queen) return;
  const visitor =
    queen.id === '#me'
      ? nest.ants.filter(ant => ant.floor && !ant.queen).sort((a, b) => a.rank - b.rank)[0]
      : nest.ants.find(ant => ant.id === '#me');
  if (!visitor) return;
  const home = { cx: visitor.cx, y: visitor.y, offset: visitor.offset, face: visitor.face };
  [visitor, queen].forEach(ant =>
    Object.assign(ant, { inAudience: true, holdTime: 0, pose: '', say: '', mate: null }),
  );
  Object.assign(queen, { offset: 45, face: -1, sayAbove: true });
  Object.assign(visitor, { cx: nest.width / 2, offset: 0, y: nest.queenY - 75, face: 1 });
  currentAudience = { visitor, queen, home, time: 0, lineIndex: -1, lines: [[visitor, nextGreeting()]] };
  $('audience-button').disabled = $('audience-shortcut').disabled = true;
  const top = $('ant-canvas').getBoundingClientRect().top + scrollY + nest.queenY - innerHeight * 0.45;
  scrollTo({ top, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
}

/** 2초 동안 걸어가서 절하고, 대사를 하나씩 2.8초 보여 준 뒤 끝낸다. */
function stepAudience(dt) {
  const audience = currentAudience,
    { visitor, queen } = audience;
  audience.time += dt;
  const progress = reducedMotion.matches ? 1 : Math.min(1, audience.time / 2);
  if (audience.lineIndex < 0) {
    visitor.offset = -115 * progress;
    visitor.y = nest.queenY - 75 + 105 * progress;
    visitor.legPhase += dt * 14;
    if (progress >= 1 && audience.time > 0.4) {
      visitor.pose = 'bow';
      audience.lineIndex = 0;
      audience.nextAt = audience.time + 0.6;
    }
    return;
  }
  if (audience.time < audience.nextAt) return;
  visitor.say = queen.say = '';
  if (audience.lineIndex >= audience.lines.length) {
    endAudience();
    drawAnts(true);
    return;
  }
  const [speaker, line] = audience.lines[audience.lineIndex++];
  speaker.say = line;
  $('audience-line').textContent = line;
  audience.nextAt = audience.time + 2.8;
}
