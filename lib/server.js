import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { detectBonus } from './game';

let client;
export function db() {
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
      global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) },
    });
  }
  return client;
}

export const COOKIE = 'ap_token';
export const j = (d, status = 200) => Response.json(d, { status });

export async function getMe() {
  const t = cookies().get(COOKIE)?.value;
  if (!t) return null;
  const { data } = await db().from('guests').select('*').eq('token', t).maybeSingle();
  return data;
}

export function setSession(res, token) {
  res.cookies.set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/',
    secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export { pub } from './game';

export async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}

// 점수판: 완료된 게임의 점수를 양쪽에 더함
export async function scoreboard() {
  const [{ data: enc }, { data: gs }] = await Promise.all([
    db().from('encounters').select('a,b,points,a_detect,b_detect').not('completed_at', 'is', null),
    db().from('guests').select('id,nickname,profile_done'),
  ]);
  const score = {}, count = {};
  for (const e of enc || []) {
    for (const id of [e.a, e.b]) { score[id] = (score[id] || 0) + (e.points || 0); count[id] = (count[id] || 0) + 1; }
    score[e.a] += detectBonus(e.a_detect);
    score[e.b] += detectBonus(e.b_detect);
  }
  const list = (gs || []).filter((g) => g.profile_done)
    .map((g) => ({ id: g.id, nickname: g.nickname, score: score[g.id] || 0, count: count[g.id] || 0 }))
    .sort((x, y) => y.score - x.score || y.count - x.count);
  let rank = 0, prev = null;
  list.forEach((r, i) => { if (r.score !== prev) { rank = i + 1; prev = r.score; } r.rank = rank; });
  return { list, games: (enc || []).length };
}

export const MODES = ['auto', 'open', 'closed'];
export async function getSettings() {
  const { data } = await db().from('settings').select('key,value');
  const s = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
  return { like_mode: MODES.includes(s.like_mode) ? s.like_mode : 'auto', result_mode: MODES.includes(s.result_mode) ? s.result_mode : 'auto' };
}

// 관리자 설정이 auto면 환경변수 시각대로, open/closed면 그대로 따름. 결과가 열리면 토큰은 마감
export async function windows() {
  const now = Date.now();
  const likeAt = process.env.LIKE_OPEN_AT, resultAt = process.env.RESULT_OPEN_AT;
  const s = await getSettings();
  const resultOpen = s.result_mode === 'open' ? true : s.result_mode === 'closed' ? false : !!resultAt && now >= Date.parse(resultAt);
  const likeTime = s.like_mode === 'open' ? true : s.like_mode === 'closed' ? false : !likeAt || now >= Date.parse(likeAt);
  return { likeOpen: likeTime && !resultOpen, resultOpen, likeAt: likeAt || null, resultAt: resultAt || null, ...s };
}

export function compatible(me, o) {
  return me.like_opt_in && o.like_opt_in &&
    (me.interest === 'ALL' || me.interest === o.gender) &&
    (o.interest === 'ALL' || o.interest === me.gender);
}

// ---- 실패 횟수 잠금: 10회 틀리면 3분 ----
export const LOCK_MAX_FAILS = 10;
export const LOCK_MS = 3 * 60 * 1000;

export function clientIp(req) {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

// 잠겨 있으면 남은 초, 아니면 0
export async function lockedFor(keys) {
  const { data } = await db().from('attempts').select('locked_until').in('key', keys);
  const now = Date.now();
  const until = Math.max(0, ...(data || []).map((r) => (r.locked_until ? Date.parse(r.locked_until) : 0)));
  return until > now ? Math.ceil((until - now) / 1000) : 0;
}

export async function recordFail(keys) {
  for (const key of keys) {
    const { data } = await db().from('attempts').select('fails').eq('key', key).maybeSingle();
    const fails = (data?.fails || 0) + 1;
    const lock = fails >= LOCK_MAX_FAILS;
    await db().from('attempts').upsert({
      key, fails: lock ? 0 : fails, updated_at: new Date().toISOString(),
      locked_until: lock ? new Date(Date.now() + LOCK_MS).toISOString() : null,
    });
  }
}

export async function clearFails(keys) {
  await db().from('attempts').delete().in('key', keys);
}

export const lockMsg = (sec) => `10회 이상 틀려서 잠겼어요. ${Math.floor(sec / 60)}분 ${sec % 60}초 후에 다시 시도해주세요`;
