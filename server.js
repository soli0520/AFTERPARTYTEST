import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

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

const PUBLIC = ['id', 'code', 'nickname', 'gender', 'age_band', 'region', 'relation', 'tags', 'mbti', 'intro', 'table_no'];
export const pub = (g) => Object.fromEntries(PUBLIC.map((k) => [k, g[k]]));

export async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}

// 점수판: 완료된 게임의 점수를 양쪽에 더함
export async function scoreboard() {
  const [{ data: enc }, { data: gs }] = await Promise.all([
    db().from('encounters').select('a,b,points').not('completed_at', 'is', null),
    db().from('guests').select('id,nickname,profile_done'),
  ]);
  const score = {}, count = {};
  for (const e of enc || []) {
    for (const id of [e.a, e.b]) { score[id] = (score[id] || 0) + (e.points || 0); count[id] = (count[id] || 0) + 1; }
  }
  const list = (gs || []).filter((g) => g.profile_done)
    .map((g) => ({ id: g.id, nickname: g.nickname, score: score[g.id] || 0, count: count[g.id] || 0 }))
    .sort((x, y) => y.score - x.score || y.count - x.count);
  let rank = 0, prev = null;
  list.forEach((r, i) => { if (r.score !== prev) { rank = i + 1; prev = r.score; } r.rank = rank; });
  return { list, games: (enc || []).length };
}

export function windows() {
  const now = Date.now();
  const likeAt = process.env.LIKE_OPEN_AT, resultAt = process.env.RESULT_OPEN_AT;
  const resultOpen = !!resultAt && now >= Date.parse(resultAt);
  const likeOpen = (!likeAt || now >= Date.parse(likeAt)) && !resultOpen;
  return { likeOpen, resultOpen, likeAt: likeAt || null, resultAt: resultAt || null };
}

export function compatible(me, o) {
  return me.like_opt_in && o.like_opt_in &&
    (me.interest === 'ALL' || me.interest === o.gender) &&
    (o.interest === 'ALL' || o.interest === me.gender);
}
