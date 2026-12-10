import { REGIONS, REGION_QUIZ, IMPRESSIONS, TELEPATHY, LOCAL_TELEPATHY, ALL_TELEPATHY, ABOUT_ME, DATE_COURSE, COMMON_MAX, HIDDEN_FOOD, HIDDEN_WEEKEND, regionName } from './data';

const regionOf = (id) => REGIONS.find((r) => r.id === id);

// same: 같은 지역 / near: 같은 권역 / far: 먼 지역 / other: 해외 등
export function relation(a, b) {
  const ra = regionOf(a.region), rb = regionOf(b.region);
  if (!ra || !rb || ra.zone === 'abroad' || rb.zone === 'abroad') return ra && rb && ra.id === rb.id ? 'same' : 'other';
  if (ra.id === rb.id) return 'same';
  if (ra.zone === rb.zone) return 'near';
  return 'far';
}

export function commons(me, o) {
  const c = [];
  if (me.region && me.region === o.region) c.push({ k: 'region', label: `${regionName(me.region)} 거주` });
  if (me.age_band && me.age_band === o.age_band) c.push({ k: 'age', label: me.age_band });
  if (me.mbti && me.mbti !== '모름' && me.mbti === o.mbti) c.push({ k: 'mbti', label: me.mbti });
  if (me.relation && me.relation === o.relation) c.push({ k: 'relation', label: me.relation });
  for (const t of me.tags || []) if ((o.tags || []).includes(t)) c.push({ k: 'tag', label: t });
  return c;
}

export function hiddenCount(me, o) {
  let n = 0;
  if (me.hidden_food && me.hidden_food === o.hidden_food) n++;
  if (me.hidden_weekend && me.hidden_weekend === o.hidden_weekend) n++;
  return n;
}

const PUBLIC = ['id', 'code', 'nickname', 'gender', 'age_band', 'region', 'relation', 'tags', 'mbti', 'intro', 'table_no'];
export const pub = (g) => ({ ...Object.fromEntries(PUBLIC.map((k) => [k, g[k]])), fav_youtube: typeof g.tp_answers?.yt === 'string' ? g.tp_answers.yt : null });

function hash(s) {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function pick(arr, n, seed) {
  const a = [...arr], out = [];
  let s = seed >>> 0;
  while (out.length < n && a.length) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    out.push(a.splice(s % a.length, 1)[0]);
  }
  return out;
}

function quizFor(regionId, seed) {
  const r = REGION_QUIZ[regionId];
  const others = Object.entries(REGION_QUIZ).filter(([k]) => k !== regionId).map(([, v]) => v);
  const mk = (field, q, sd) => {
    const wrong = pick(others, 3, sd).map((v) => v[field]);
    const options = pick([r[field], ...wrong], 4, sd + 11);
    return { q, options, answer: options.indexOf(r[field]) };
  };
  const name = regionName(regionId);
  return [mk('food', `${name}의 대표 먹거리는?`, seed), mk('place', `${name}에서 꼭 가봐야 할 곳은?`, seed + 5)];
}

export const hasLie = (g) =>
  Array.isArray(g.tl_items) && g.tl_items.length === 3 && g.tl_items.every((t) => t && t.trim()) &&
  Number.isInteger(g.tl_lie) && g.tl_lie >= 0 && g.tl_lie < 3;

// 둘 다 솔로 참여 + 서로의 관심 조건이 맞는지
export function compatible(me, o) {
  return !!(me.like_opt_in && o.like_opt_in &&
    (me.interest === 'ALL' || me.interest === o.gender) &&
    (o.interest === 'ALL' || o.interest === me.gender));
}

// 2라운드 종류 결정 (위에서부터 먼저 맞는 것)
export function round2Type(a, b) {
  const seed = hash(a.id + b.id);
  if (hasLie(a) && hasLie(b)) return 'lie';
  if (compatible(a, b)) return 'datecourse';
  if (a.gender && b.gender && a.gender !== b.gender) return 'aboutme';
  if (commons(a, b).length === 0) return 'reaction';
  if (relation(a, b) === 'far' && REGION_QUIZ[a.region] && REGION_QUIZ[b.region]) return 'quiz';
  return seed % 2 ? 'common' : 'telepathy';
}

// 1라운드 첫인상 고정 + 2라운드는 상황별. a.id < b.id 순서로 호출. force는 테스트 화면용
export function buildGame(a, b, force) {
  const seed = hash(a.id + b.id);
  const rel = relation(a, b);
  const rounds = [{ type: 'impression' }];
  const t = force || round2Type(a, b);
  if (t === 'lie') {
    rounds.push({ type: 'lie', [a.id]: { items: b.tl_items, lie: b.tl_lie }, [b.id]: { items: a.tl_items, lie: a.tl_lie } });
  } else if (t === 'datecourse') {
    rounds.push({ type: 'datecourse' });
  } else if (t === 'aboutme') {
    rounds.push({ type: 'aboutme', qs: pick(ABOUT_ME, 3, seed) });
  } else if (t === 'reaction') {
    rounds.push({ type: 'reaction' });
  } else if (t === 'quiz' && REGION_QUIZ[a.region] && REGION_QUIZ[b.region]) {
    rounds.push({ type: 'quiz', [a.id]: quizFor(b.region, seed), [b.id]: quizFor(a.region, seed + 7) });
  } else if (t === 'common') {
    rounds.push({ type: 'common' });
  } else {
    const qs = rel === 'same'
      ? [...pick(LOCAL_TELEPATHY, 1, seed), ...pick(TELEPATHY, 2, seed + 1)]
      : pick(TELEPATHY, 3, seed);
    rounds.push({ type: 'telepathy', local: rel === 'same', qs });
  }
  return { type: 'v2', payload: { rounds } };
}

// 기본 1점 + 공개 공통점 0개면 +2 + 다른 테이블이면 +1 (둘 다 받음)
export function points(a, b) {
  return 1 + (commons(a, b).length === 0 ? 2 : 0) + (a.table_no && b.table_no && a.table_no !== b.table_no ? 1 : 0);
}

const idx = (n) => (v) => Number.isInteger(v) && v >= 0 && v < n;
export function validAnswer(payload, meId, ans) {
  const rounds = payload?.rounds || [];
  if (!Array.isArray(ans) || ans.length !== rounds.length) return false;
  return rounds.every((r, i) => {
    const a = ans[i];
    if (!a || typeof a !== 'object') return false;
    if (r.type === 'impression') {
      return Array.isArray(a.kw) && a.kw.length === 2 && a.kw[0] !== a.kw[1] && a.kw.every(idx(IMPRESSIONS.length)) &&
        typeof a.mbti === 'string' && /^[EI][SN][TF][JP]$/.test(a.mbti);
    }
    if (r.type === 'telepathy') {
      const n = r.qs.length;
      // mine은 서버가 프로필의 미리 답한 값으로 채움 (fillAnswer)
      return Array.isArray(a.mine) && Array.isArray(a.guess) && a.mine.length === n && a.guess.length === n &&
        a.mine.every(idx(4)) && a.guess.every(idx(4));
    }
    if (r.type === 'aboutme' || r.type === 'debate') {
      const n = r.qs.length, k = r.qs[0]?.o.length || 4;
      return Array.isArray(a.mine) && Array.isArray(a.guess) && a.mine.length === n && a.guess.length === n &&
        a.mine.every(idx(k)) && a.guess.every(idx(k));
    }
    if (r.type === 'datecourse') return Array.isArray(a.picks) && a.picks.length === DATE_COURSE.length && a.picks.every(idx(4));
    if (r.type === 'common') {
      return Array.isArray(a.items) && a.items.length <= COMMON_MAX &&
        a.items.every((t) => typeof t === 'string' && t.trim().length > 0 && t.length <= 20);
    }
    if (r.type === 'quiz') return Array.isArray(a.quiz) && a.quiz.length === (r[meId] || []).length && a.quiz.every(idx(4));
    if (r.type === 'reaction') return typeof a.ms === 'number' && a.ms >= 80 && a.ms <= 5000;
    if (r.type === 'lie') return idx(3)(a.pick);
    return false;
  });
}

// 이심전심·나를 맞혀봐: 질문 id (예전 게임은 문구로 찾음)
export const tpId = (q) => q.id || [...ALL_TELEPATHY, ...ABOUT_ME].find((t) => t.q === q.q)?.id;

// 프로필의 이심전심 답이 다 있는지
export function tpMissing(g) {
  const a = g.tp_answers || {};
  const bad = (t, n) => !Number.isInteger(a[t.id]) || a[t.id] < 0 || a[t.id] >= n;
  return ALL_TELEPATHY.filter((t) => bad(t, 4)).length + ABOUT_ME.filter((t) => bad(t, 4)).length;
}

// 제출 직전: 이심전심 라운드의 "내 답"을 프로필에서 채움. 빠진 답이 있으면 null
export function fillAnswer(payload, me, ans) {
  if (!Array.isArray(ans)) return ans;
  const out = ans.map((a, i) => {
    const r = payload?.rounds?.[i];
    if (!r || !['telepathy', 'aboutme', 'debate'].includes(r.type) || !a || typeof a !== 'object') return a;
    const mine = r.qs.map((q) => me.tp_answers?.[tpId(q)]);
    return mine.every(Number.isInteger) ? { guess: a.guess, mine } : null;
  });
  return out.includes(null) ? null : out;
}

// 숨은 취향 탐정: 상대의 좋아하는 음식 / 주말 루틴을 3번 안에 맞히기, 하나 맞힐 때마다 개인 +1
export const DETECT = {
  food: { label: '좋아하는 음식', options: HIDDEN_FOOD },
  weekend: { label: '주말 루틴', options: HIDDEN_WEEKEND },
};
export const DETECT_TRIES = 3;
export function applyDetect(state, other, field, value) {
  const s = { tries: 0, food: false, weekend: false, ...(state || {}) };
  if (!DETECT[field] || s[field] || s.tries >= DETECT_TRIES) return { state: s, ok: false };
  s.tries += 1;
  const hit = other[`hidden_${field}`] === value;
  if (hit) s[field] = true;
  return { state: s, ok: true, hit };
}
export const detectBonus = (s) => (s ? (s.food ? 1 : 0) + (s.weekend ? 1 : 0) : 0);

// 화면용 데이터: 서버 API와 테스트 화면이 함께 씀. e = encounter 행
export function makeView(me, o, e) {
  const isA = e.a === me.id;
  const myAns = isA ? e.a_answer : e.b_answer;
  const theirAns = isA ? e.b_answer : e.a_answer;
  const myDetect = isA ? e.a_detect : e.b_detect;
  const done = !!e.completed_at;
  const rounds = (e.payload?.rounds || []).map((r) => {
    if (r.type === 'quiz') {
      return { type: 'quiz', mine: r[me.id].map((q) => (myAns ? q : { q: q.q, options: q.options })), theirs: done ? r[o.id] : null };
    }
    if (r.type === 'lie') {
      return { type: 'lie', mine: { items: r[me.id].items, lie: myAns ? r[me.id].lie : undefined }, theirs: done ? r[o.id] : null };
    }
    return r;
  });
  return {
    other: pub(o),
    meMbti: me.mbti,
    myTp: me.tp_answers || {},
    commons: commons(me, o),
    hidden: hiddenCount(me, o),
    relation: relation(me, o),
    rounds,
    myAnswer: myAns || null,
    theirAnswered: !!theirAns,
    theirAnswer: done ? theirAns : null,
    done,
    points: e.points,
    detect: done ? { tries: 0, food: false, weekend: false, ...(myDetect || {}) } : null,
  };
}
