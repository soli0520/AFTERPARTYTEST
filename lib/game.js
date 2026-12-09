import { REGIONS, REGION_QUIZ, BALANCE, LOCAL_BALANCE, regionName } from './data';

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

// a.id < b.id 순서로 호출
export function buildGame(a, b) {
  const rel = relation(a, b);
  const seed = hash(a.id + b.id);
  if (rel === 'same') {
    return { type: 'local', payload: { region: regionName(a.region), balance: pick(LOCAL_BALANCE, 2, seed) } };
  }
  if (rel === 'far' && REGION_QUIZ[a.region] && REGION_QUIZ[b.region]) {
    return { type: 'quiz', payload: { [a.id]: quizFor(b.region, seed), [b.id]: quizFor(a.region, seed + 7) } };
  }
  return { type: 'balance', payload: { near: rel === 'near', balance: pick(BALANCE, 3, seed) } };
}

// 기본 1점 + 공개 공통점 0개면 +2 + 다른 테이블이면 +1
export function points(a, b) {
  return 1 + (commons(a, b).length === 0 ? 2 : 0) + (a.table_no && b.table_no && a.table_no !== b.table_no ? 1 : 0);
}

const isBin = (v) => v === 0 || v === 1;
export function validAnswer(type, payload, meId, ans) {
  if (!ans || typeof ans !== 'object') return false;
  if (type === 'local') {
    return typeof ans.pick === 'string' && ans.pick.trim().length > 0 && ans.pick.length <= 60 &&
      Array.isArray(ans.balance) && ans.balance.length === payload.balance.length && ans.balance.every(isBin);
  }
  if (type === 'balance') {
    return Array.isArray(ans.balance) && ans.balance.length === payload.balance.length && ans.balance.every(isBin);
  }
  if (type === 'quiz') {
    const qs = payload[meId] || [];
    return Array.isArray(ans.quiz) && ans.quiz.length === qs.length && ans.quiz.every((v) => Number.isInteger(v) && v >= 0 && v < 4);
  }
  return false;
}
