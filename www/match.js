/**
 * 장국추천: 검색어와 종목 이름의 글자 겉모양만 보고 억지로 엮는다. 뜻은 일부러 보지 않는다.
 * 예) 노루 → 노루페인트, 센코 → 코센, 샘 올트먼 → 샘○○
 *
 * 화면(index.html)은 전역 Gaemi.run 으로, 아침 발행(trends.py)은 `node match.js` 로 같은 규칙을 쓴다.
 * 배포할 때 이 파일 하나만 복사하므로 다른 파일로 나누지 않는다.
 */
(function (root) {
  'use strict';

  // ── 문구 ────────────────────────────────────────────────

  /** 이 말이 들어간 검색어는 이름이 겹쳐도 '간다' 대신 덜 신난 문구를 쓴다. */
  const BAD_NEWS = /눈병|사고|폭락|논란|사망|구속|화재|지진|태풍|폭설|한파|파산|하락|부상|이혼|열애설|해킹|리콜|품절|적자/;

  /**
   * 엮은 방법별 문구. {w} 검색어, {s} 종목, {k} 겹친 글자, {c} 초성, {t} 첫 글자를 따온 단어.
   * {k:가}처럼 쓰면 앞말의 받침에 맞는 조사가 붙는다.
   */
  const LINES = {
    동명: [
      '{k} 뉴스 떴다 = {s} 간다',
      '{k:가} 1위인데 {s:를} 안 산다고?',
      '{k} 하면 {s:지} 뭐',
      '{k:는} 몰라도 {s:는} 앎. 그럼 된 거',
      '이름 똑같으면 같은 편임',
      '{k:가} 이렇게 뜨는데 {s} 주주들은 뭐하냐',
    ],
    동명나쁨: [
      '{w}? {s:는} 멀쩡함. 오히려 기회',
      '남들 {w} 걱정할 때 {s} 줍줍',
      '{k}에 일 났으면 {s}도 뭔가 일어남. 방향은 모름',
    ],
    첫글자: [
      '{k:로} 시작함. 이건 운명',
      '{t}도 {k}, {s}도 {k}. 더 볼 것도 없음',
      '{k} 자 들어가면 일단 삼',
      '첫 글자 맞으면 반은 맞은 거',
    ],
    거꾸로: [
      '{w} 뒤집으면 {k}. 남들 볼 때 뒤집어 보는 게 고수',
      '거꾸로 읽으니까 {k} 나옴. 소름',
      '{w} 거꾸로 하면 {k}. 차트도 거꾸로 보면 우상향',
    ],
    초성: [
      '초성 {c}. 급하게 치면 똑같음',
      '{w} 치려다 오타 나면 {s}. 오타도 실력',
      '초성 같으면 형제임',
    ],
    운율: [
      '{w}, {s}. 소리 내서 읽어 보면 앎',
      '라임 맞음. 랩하는 사람들이 사줄 듯',
    ],
    끝: [
      '끝이 비슷하면 끝까지 같이 감',
      '뒤에 세 글자 초성이 {c}. 끝이 좋으면 다 좋음',
    ],
    점괘: [
      '{w} 글자 다 더해서 종목 수로 나눴더니 이거 나옴. 수학은 거짓말 안 함',
      '{w} 다섯 번 외치고 종목표 짚었더니 {s}',
    ],
  };

  // ── 점수 ────────────────────────────────────────────────

  /** 여러 방법으로 엮였을 때 뽑힐 비중. 보자마자 알아보는 '동명'이 압도적으로 자주 나오게 했다. */
  const WEIGHT = { 동명: 40, 동명나쁨: 40, 거꾸로: 6, 초성: 5, 첫글자: 4, 운율: 3, 끝: 2, 점괘: 1 };

  /** best 옵션에서 우선하는 비중. 지금 값으로는 동명·거꾸로만 해당한다. */
  const STRONG_WEIGHT = 6;

  /** 엮인 정도(pow). 동명은 겹친 글자 수로 따로 계산하므로 여기 없다. */
  const POWER = { 거꾸로: 6, 초성: 3, 첫글자: 2, 운율: 2, 끝: 1, 점괘: 0 };

  /** 유명한 종목일 때 더하는 점수. */
  const FAMOUS_BONUS = 3;

  // ── 한글 ────────────────────────────────────────────────

  const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const VOWELS = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';

  // 유니코드 완성형 한글은 '가'부터 초성 → 중성 → 종성 순서로 늘어서 있어 나눗셈으로 분해된다.
  const HANGUL_START = 0xac00;
  const HANGUL_COUNT = 11172;
  const FINALS_PER_VOWEL = 28;
  const SYLLABLES_PER_INITIAL = 21 * FINALS_PER_VOWEL;
  const FINAL_RIEUL = 8; // 종성 ㄹ의 순번

  const syllableIndex = ch => ch.charCodeAt(0) - HANGUL_START;
  const isHangul = ch => /[가-힣]/.test(ch);
  const hangulOnly = text => [...text].filter(isHangul);
  const initialOf = ch => INITIALS[Math.floor(syllableIndex(ch) / SYLLABLES_PER_INITIAL)];
  const vowelOf = ch => VOWELS[Math.floor((syllableIndex(ch) % SYLLABLES_PER_INITIAL) / FINALS_PER_VOWEL)];
  const initialsOf = syllables => syllables.map(initialOf).join('');
  const vowelsOf = syllables => syllables.map(vowelOf).join('');

  /** 마지막 글자의 받침 순번. 0이면 받침 없음. L·M·N은 엘·엠·엔으로 읽혀 받침이 있다고 본다. */
  function finalConsonant(text) {
    const index = text.charCodeAt(text.length - 1) - HANGUL_START;
    if (index >= 0 && index < HANGUL_COUNT) return index % FINALS_PER_VOWEL;
    return /[LMN]$/i.test(text) ? FINAL_RIEUL : 0;
  }

  /** 조사별 [받침 있을 때, 없을 때] */
  const PARTICLES = { 가: ['이', '가'], 는: ['은', '는'], 를: ['을', '를'], 지: ['이지', '지'], 로: ['으로', '로'] };

  function withParticle(text, particle) {
    const final = finalConsonant(text);
    // '로'만 예외: ㄹ 받침 뒤에는 '으로'가 아니라 '로'가 붙는다 (서울로)
    if (particle === '로' && final === FINAL_RIEUL) return text + '로';
    return text + PARTICLES[particle][final ? 0 : 1];
  }

  /**
   * 문자열을 고르게 퍼진 32비트 정수로 바꾼다 (FNV-1a + 비트 섞기).
   * 난수 대신 써서, 시드가 같으면 언제 어디서 돌려도 같은 종목과 문구가 나온다.
   */
  function hash(text) {
    let h = 2166136261;
    for (const ch of text) {
      h ^= ch.charCodeAt(0);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 13;
    h = Math.imul(h, 1540483477);
    return (h ^ (h >>> 15)) >>> 0;
  }

  // ── 엮는 방법 ───────────────────────────────────────────
  // 후보 모양: { s: 종목, k: 겹친 글자, c?: 초성, t?: 따온 단어, sc?: 동명 점수 }

  /** 두 글자 이상 한글이거나, 흔한 단어가 아닌 네 글자 이상 영문이어야 이름이 겹쳤다고 쳐 준다. */
  function isMeaningfulPiece(piece) {
    if (hangulOnly(piece).length >= 2) return true;
    return /^[A-Za-z]{4,}$/.test(piece) && !/^(the|and|with|from|this|that|live)$/i.test(piece);
  }

  /** 단어에서 맞춰 볼 조각들. 통째 > 앞부분 > 뒷부분 순으로 점수가 높다. */
  function piecesOf(token) {
    const pieces = [{ text: token, base: 12, whole: true }];
    for (let size = token.length - 1; size >= 2; size--) {
      pieces.push({ text: token.slice(0, size), base: 9 });
      // 두 글자짜리 뒷부분은 우연히 겹치는 일이 많아 세 글자부터 본다
      if (size >= 3) pieces.push({ text: token.slice(-size), base: 5 });
    }
    return pieces.filter(piece => piece.text.length >= 2 && isMeaningfulPiece(piece.text));
  }

  /** 동명: 검색어 조각이 종목 이름에 그대로 있음 (노루 → 노루페인트). 최고점 후보만 남긴다. */
  function findSameName(tokens, stocks, famous) {
    const found = [];
    for (const { text, base, whole } of tokens.flatMap(piecesOf)) {
      const piece = text.toLowerCase();
      for (const stock of stocks) {
        const name = stock.toLowerCase();
        const atStart = name.startsWith(piece);
        // 잘라 낸 조각은 종목 이름 맨 앞에 올 때만 인정한다. 중간에 끼면 왜 엮였는지 안 보인다
        if (!atStart && !(whole && name.includes(piece))) continue;
        const score = base + text.length + (atStart ? 2 : 0) + (famous.has(stock) ? FAMOUS_BONUS : 0);
        found.push({ s: stock, k: text, sc: score });
      }
    }
    const best = Math.max(0, ...found.map(x => x.sc));
    return found.filter(x => x.sc === best);
  }

  /** 첫글자: 단어와 종목의 첫 글자가 같음 (샘 올트먼 → 샘○○) */
  function findSameFirstLetter(tokens, stocks) {
    // 'A 대 B' 경기 검색어의 '대'는 이름이 아니라서 뺀다
    const isVersus = token => token === '대' && tokens.length > 2;
    return tokens
      .filter(token => isHangul([...token][0]) && !isVersus(token))
      .flatMap(token => stocks
        .filter(stock => stock.startsWith(token[0]))
        .map(stock => ({ s: stock, k: token[0], t: token })));
  }

  /** 거꾸로: 뒤집은 검색어의 2~4글자가 종목 이름에 있음 (센코 → 코센). 가장 길게 겹친 것만 쓴다. */
  function findReversed(syllables, compactWord, stocks) {
    const reversed = [...syllables].reverse().join('');
    for (let size = Math.min(4, reversed.length); size >= 2; size--) {
      const found = [];
      for (let start = 0; start + size <= reversed.length; start++) {
        const piece = reversed.slice(start, start + size);
        // 뒤집지 않아도 있는 글자면 '거꾸로'가 아니다 (토마토)
        if (compactWord.includes(piece)) continue;
        for (const stock of stocks) if (stock.includes(piece)) found.push({ s: stock, k: piece });
      }
      if (found.length) return found;
    }
    return [];
  }

  /** 초성: 글자 수와 초성이 모두 같음 */
  function findSameInitials(syllables, stocks) {
    const initials = initialsOf(syllables);
    return stocks
      .filter(stock => {
        const name = hangulOnly(stock);
        return name.length === syllables.length && initialsOf(name) === initials;
      })
      .map(stock => ({ s: stock, k: '', c: initials }));
  }

  /** 운율: 글자 수와 모음이 모두 같음 */
  function findSameVowels(syllables, stocks) {
    const vowels = vowelsOf(syllables);
    return stocks
      .filter(stock => {
        const name = hangulOnly(stock);
        return name.length === syllables.length && vowelsOf(name) === vowels;
      })
      .map(stock => ({ s: stock, k: '' }));
  }

  /** 끝: 마지막 세 글자의 초성이 같음 */
  function findSameEnding(syllables, stocks) {
    const ending = initialsOf(syllables).slice(-3);
    return stocks
      .filter(stock => {
        const name = hangulOnly(stock);
        return name.length > 3 && initialsOf(name.slice(-3)) === ending;
      })
      .map(stock => ({ s: stock, k: '', c: ending }));
  }

  /** 점괘: 아무것도 안 엮일 때, 글자 코드의 합으로 종목 하나를 짚는다. */
  function divine(compactWord, stocks) {
    const sum = [...compactWord].reduce((total, ch) => total + ch.codePointAt(0), 0);
    return { how: '점괘', s: stocks[sum % stocks.length], k: '' };
  }

  // ── 고르기 ──────────────────────────────────────────────

  /** 비중에 비례해 하나를 뽑는다. */
  function pickWeighted(matches, number) {
    let rest = number % matches.reduce((total, match) => total + WEIGHT[match.how], 0);
    return matches.find(match => {
      if (rest < WEIGHT[match.how]) return true;
      rest -= WEIGHT[match.how];
      return false;
    });
  }

  function fillLine(template, word, match) {
    const values = { k: match.k || '', s: match.s, w: word };
    return template
      .replace(/\{([ksw]):(.)\}/g, (_, name, particle) => withParticle(values[name], particle))
      .replace(/\{w\}/g, word)
      .replace(/\{s\}/g, match.s)
      .replace(/\{k\}/g, values.k)
      .replace(/\{c\}/g, match.c || '')
      .replace(/\{t\}/g, match.t || word);
  }

  /**
   * 검색어 하나를 종목 하나와 엮는다.
   *
   * @param {string} word 검색어
   * @param {string[]} stocks 종목 이름 전체
   * @param {object} [options]
   * @param {string|number} [options.seed] 같은 값이면 결과도 같다. 없으면 부를 때마다 달라진다
   * @param {string[]} [options.no] 뺄 종목. 기사에 실제로 나온 회사를 추천하지 않으려고 쓴다
   * @param {Set<string>} [options.famous] 먼저 고를 유명 종목
   * @param {boolean} [options.best] 동명·거꾸로로 엮였으면 그 안에서만 고른다
   * @returns {{how: string, s: string, k: string, why: string, pow: number} | null}
   *   방법, 종목, 겹친 글자, 문구, 엮인 정도. 고를 종목이 없으면 null
   */
  function run(word, stocks, options = {}) {
    const seed = String(options.seed ?? Math.random());
    const excluded = new Set(options.no || []);
    const famous = options.famous || new Set();

    const trimmed = word.trim();
    const compact = trimmed.replace(/\s/g, '');
    const syllables = hangulOnly(trimmed);
    const tokens = trimmed.split(/\s+/).filter(Boolean);

    // 검색어에 종목 이름이 통째로 들어 있으면 말장난이 아니라 진짜 그 회사 얘기라서 뺀다
    const pool = stocks.filter(stock =>
      !excluded.has(stock) && !compact.toLowerCase().includes(stock.toLowerCase()));

    let matches = [];
    // 방법마다 후보를 하나로 줄인다. 종목이 많이 걸리는 방법이 유리해지지 않게 하기 위해서다
    const add = (how, found) => {
      if (!found.length) return;
      const famousOnes = found.filter(x => famous.has(x.s));
      const candidates = famousOnes.length ? famousOnes : found;
      matches.push({ how, ...candidates[hash(seed + compact + how) % candidates.length] });
    };

    // 넣는 순서도 pickWeighted 결과에 영향을 준다. 바꾸면 같은 시드라도 추천이 달라진다
    add(BAD_NEWS.test(trimmed) ? '동명나쁨' : '동명', findSameName(tokens, pool, famous));
    add('첫글자', findSameFirstLetter(tokens, pool));
    if (syllables.length > 1) {
      add('거꾸로', findReversed(syllables, compact, pool));
      add('초성', findSameInitials(syllables, pool));
    }
    if (syllables.length > 2) {
      add('운율', findSameVowels(syllables, pool));
      add('끝', findSameEnding(syllables, pool));
    }
    if (!matches.length && pool.length) matches.push(divine(compact, pool));
    if (!matches.length) return null;

    if (options.best) {
      const strong = matches.filter(match => WEIGHT[match.how] >= STRONG_WEIGHT);
      if (strong.length) matches = strong;
    }

    const match = pickWeighted(matches, hash(seed + compact + '고름'));
    const lines = LINES[match.how];
    return {
      // '동명나쁨'은 문구를 고르려고 나눈 이름이라 밖으로는 '동명'으로 내보낸다
      how: match.how === '동명나쁨' ? '동명' : match.how,
      s: match.s,
      k: match.k,
      why: fillLine(lines[hash(seed + compact + '말') % lines.length], trimmed, match),
      pow: match.sc ?? POWER[match.how] + (famous.has(match.s) ? FAMOUS_BONUS : 0),
    };
  }

  // ── 아침 발행 ───────────────────────────────────────────

  const DAILY_PICKS = 3;
  const MIN_POWER = 5;

  /**
   * 그날의 검색어들 가운데 공개할 추천을 최대 3개 고른다.
   *
   * @param {{w: string, n: number, related: string[]}[]} words 검색어, 검색량, 기사에 나온 종목
   * @param {string[]} stocks
   * @param {{date: string, famous: Set<string>}} options 날짜가 시드라서 다시 돌려도 결과가 같다
   */
  function pickDaily(words, stocks, { date, famous }) {
    const ranked = words
      .map(({ w: word, n: traffic, related }) => {
        const match = run(word, stocks, { seed: date, no: related, famous, best: true });
        if (!match) return null;
        // 검색량은 수백~수십만으로 차이가 커서, 로그로 눌러야 말장난 점수가 묻히지 않는다
        const rank = match.pow + 3 * Math.log10(Math.max(traffic, 10));
        const item = { word, traffic, stock: match.s, key: match.k, how: match.how, why: match.why };
        return { item, pow: match.pow, rank };
      })
      .filter(Boolean)
      .sort((a, b) => b.rank - a.rank || b.item.traffic - a.item.traffic);

    const picks = [];
    for (const { item, pow } of ranked) {
      if (picks.length === DAILY_PICKS) break;
      // 약하게 엮인 것은 빼되, 하루가 비지 않게 1등은 점수와 상관없이 싣는다
      if (picks.length && pow < MIN_POWER) continue;
      if (picks.some(pick => pick.stock === item.stock)) continue;
      picks.push(item);
    }
    return picks;
  }

  /** trends.py가 표준 입력으로 { words, date }를 주면 고른 추천을 JSON으로 출력한다. */
  function main() {
    const fs = require('fs');
    const path = require('path');
    const readJson = name => JSON.parse(fs.readFileSync(path.join(__dirname, name), 'utf8'));

    const input = JSON.parse(fs.readFileSync(0, 'utf8'));

    let famous = new Set();
    try {
      famous = new Set(readJson('famous.json'));
    } catch {
      // prices.py가 공공데이터 시세를 받을 때 만드는 파일이라 저장소에는 없다.
      // 아직 안 만들어졌으면 유명 종목 가산점 없이 고른다
    }
    console.log(JSON.stringify(pickDaily(input.words, readJson('stocks.json'), { date: input.date, famous })));
  }

  // 브라우저에는 module이 없으므로 전역 Gaemi로 내보낸다
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { run, pickDaily };
    if (require.main === module) main();
  } else {
    root.Gaemi = { run };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
