import { compatible, db, getMe, j, pub, readJson, windows } from '@/lib/server';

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
  const w = windows();
  if (!me.like_opt_in) return j({ optIn: false, ...w });
  const [list, { data: mine }] = await Promise.all([
    candidates(me),
    db().from('likes').select('to_id').eq('from_id', me.id),
  ]);
  return j({ optIn: true, ...w, candidates: list.map(pub), selected: (mine || []).map((l) => l.to_id) });
}

export async function POST(req) {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  if (!me.like_opt_in) return j({ error: 'optin' }, 403);
  if (!windows().likeOpen) return j({ error: '지금은 호감 선택 시간이 아니에요' }, 403);
  const { ids } = await readJson(req);
  if (!Array.isArray(ids) || ids.length > 3) return j({ error: '최대 3명까지 고를 수 있어요' }, 400);
  const allowed = new Set((await candidates(me)).map((o) => o.id));
  if (!ids.every((id) => allowed.has(id))) return j({ error: 'invalid' }, 400);
  await db().from('likes').delete().eq('from_id', me.id);
  if (ids.length) await db().from('likes').insert(ids.map((to_id) => ({ from_id: me.id, to_id })));
  return j({ ok: true });
}
