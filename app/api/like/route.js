import { compatible, db, getMe, j, pub, readJson, windows } from '@/lib/server';
import { TOKENS_TOTAL } from '@/lib/data';

export const dynamic = 'force-dynamic';

// 후보 = 게임을 함께 완료한 사람 중, 서로 관심 조건이 맞고 호감 표시에 참여한 사람
async function candidates(me) {
  const { data: enc } = await db().from('encounters').select('a,b')
    .not('completed_at', 'is', null).or(`a.eq.${me.id},b.eq.${me.id}`);
  const ids = [...new Set((enc || []).map((e) => (e.a === me.id ? e.b : e.a)))];
  if (!ids.length) return [];
  const { data: gs } = await db().from('guests').select('*').in('id', ids);
  return (gs || []).filter((o) => compatible(me, o));
}

export async function GET() {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  const w = await windows();
  if (!me.like_opt_in) return j({ optIn: false, ...w });
  const [list, { data: mine }] = await Promise.all([
    candidates(me),
    db().from('likes').select('to_id,tokens').eq('from_id', me.id),
  ]);
  const alloc = Object.fromEntries((mine || []).map((l) => [l.to_id, l.tokens || 1]));
  return j({ optIn: true, ...w, total: TOKENS_TOTAL, candidates: list.map(pub), alloc });
}

// body: { alloc: { [guestId]: 토큰수 } } — 합계 10개 이하, 한 사람에 1~10개
export async function POST(req) {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  if (!me.like_opt_in) return j({ error: 'optin' }, 403);
  if (!(await windows()).likeOpen) return j({ error: '지금은 토큰을 줄 수 있는 시간이 아니에요' }, 403);
  const { alloc } = await readJson(req);
  if (!alloc || typeof alloc !== 'object') return j({ error: 'invalid' }, 400);
  const entries = Object.entries(alloc).filter(([, n]) => n > 0);
  if (!entries.every(([, n]) => Number.isInteger(n) && n <= TOKENS_TOTAL)) return j({ error: 'invalid' }, 400);
  const sum = entries.reduce((s, [, n]) => s + n, 0);
  if (sum > TOKENS_TOTAL) return j({ error: `토큰은 총 ${TOKENS_TOTAL}개까지예요` }, 400);
  const allowed = new Set((await candidates(me)).map((o) => o.id));
  if (!entries.every(([id]) => allowed.has(id))) return j({ error: 'invalid' }, 400);
  await db().from('likes').delete().eq('from_id', me.id);
  if (entries.length) {
    const { error } = await db().from('likes').insert(entries.map(([to_id, tokens]) => ({ from_id: me.id, to_id, tokens })));
    if (error) return j({ error: error.message }, 500);
  }
  return j({ ok: true });
}
