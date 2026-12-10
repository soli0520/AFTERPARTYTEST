import { clearFails, db, getMe, j, lockedFor, lockMsg, readJson, recordFail } from '@/lib/server';
import { applyDetect, buildGame, fillAnswer, makeView, points, validAnswer } from '@/lib/game';

export const dynamic = 'force-dynamic';

async function load(code) {
  const me = await getMe();
  if (!me) return { err: j({ error: 'login' }, 401) };
  if (!me.profile_done) return { err: j({ error: 'my_profile' }, 409) };
  // 상대 코드 직접 입력: 없는 코드를 10회 넣으면 3분 잠금
  const keys = [`scan:${me.id}`];
  const wait = await lockedFor(keys);
  if (wait) return { err: j({ error: 'locked', message: lockMsg(wait), wait }, 429) };
  const { data: o } = await db().from('guests').select('*').eq('code', String(code || '').trim().toUpperCase()).maybeSingle();
  if (!o) {
    await recordFail(keys);
    const after = await lockedFor(keys);
    return { err: after ? j({ error: 'locked', message: lockMsg(after), wait: after }, 429) : j({ error: 'notfound' }, 404) };
  }
  await clearFails(keys);
  if (o.id === me.id) return { err: j({ error: 'self' }, 400) };
  if (!o.profile_done) return { err: j({ error: 'other_profile' }, 409) };
  return { me, o };
}

async function getEnc(me, o) {
  const [a, b] = me.id < o.id ? [me, o] : [o, me];
  const q = () => db().from('encounters').select('*').eq('a', a.id).eq('b', b.id).maybeSingle();
  let { data } = await q();
  if (!data) {
    const g = buildGame(a, b);
    await db().from('encounters').upsert(
      { a: a.id, b: b.id, game_type: g.type, payload: { ...g.payload, by: me.id } }, // by: 먼저 찍은 사람 → 상대 화면 자동 이동용
      { onConflict: 'a,b', ignoreDuplicates: true },
    );
    ({ data } = await q());
  } else if (!data.completed_at && (data.game_type !== 'v2' || data.payload?.rounds?.some((r) => r.type === 'debate'))) {
    // 예전 형식(또는 없어진 연애 논쟁)으로 시작만 하고 안 끝난 게임은 새 게임으로 교체
    const g = buildGame(a, b);
    await db().from('encounters').update({ game_type: g.type, payload: { ...g.payload, by: me.id }, a_answer: null, b_answer: null, created_at: new Date().toISOString() }).eq('id', data.id);
    ({ data } = await q());
  }
  return data;
}

export async function GET(req) {
  const code = new URL(req.url).searchParams.get('code');
  const r = await load(code);
  if (r.err) return r.err;
  const e = await getEnc(r.me, r.o);
  return j(makeView(r.me, r.o, e));
}

export async function POST(req) {
  const { code, answer, detect } = await readJson(req);
  const r = await load(code);
  if (r.err) return r.err;
  const { me, o } = r;
  let e = await getEnc(me, o);
  const side = e.a === me.id ? 'a' : 'b';

  // 숨은 취향 탐정 (게임 완료 후)
  if (detect) {
    if (!e.completed_at) return j({ error: 'not_done' }, 400);
    const res = applyDetect(e[`${side}_detect`], o, detect.field, detect.value);
    if (res.ok) await db().from('encounters').update({ [`${side}_detect`]: res.state }).eq('id', e.id);
    e = await getEnc(me, o);
    return j({ ...makeView(me, o, e), lastHit: res.ok ? res.hit : null });
  }

  const mine = `${side}_answer`;
  if (!e[mine]) {
    const full = fillAnswer(e.payload, me, answer);
    if (!full) return j({ error: 'tp_missing' }, 409);
    if (!validAnswer(e.payload, me.id, full)) return j({ error: 'invalid' }, 400);
    await db().from('encounters').update({ [mine]: full }).eq('id', e.id).is(mine, null);
    e = await getEnc(me, o);
  }
  if (e.a_answer && e.b_answer && !e.completed_at) {
    const [a, b] = e.a === me.id ? [me, o] : [o, me];
    await db().from('encounters')
      .update({ completed_at: new Date().toISOString(), points: points(a, b) })
      .eq('id', e.id).is('completed_at', null);
    e = await getEnc(me, o);
  }
  return j(makeView(me, o, e));
}
