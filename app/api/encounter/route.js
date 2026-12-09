import { db, getMe, j, pub, readJson } from '@/lib/server';
import { buildGame, commons, hiddenCount, points, relation, validAnswer } from '@/lib/game';

export const dynamic = 'force-dynamic';

async function load(code) {
  const me = await getMe();
  if (!me) return { err: j({ error: 'login' }, 401) };
  if (!me.profile_done) return { err: j({ error: 'my_profile' }, 409) };
  const { data: o } = await db().from('guests').select('*').eq('code', String(code || '').trim().toUpperCase()).maybeSingle();
  if (!o) return { err: j({ error: 'notfound' }, 404) };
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
      { a: a.id, b: b.id, game_type: g.type, payload: g.payload },
      { onConflict: 'a,b', ignoreDuplicates: true },
    );
    ({ data } = await q());
  }
  return data;
}

function view(me, o, e) {
  const mine = e.a === me.id ? 'a_answer' : 'b_answer';
  const theirs = mine === 'a_answer' ? 'b_answer' : 'a_answer';
  const done = !!e.completed_at;
  let payload = e.payload;
  if (e.game_type === 'quiz') {
    const reveal = done || !!e[mine];
    payload = {
      mine: e.payload[me.id].map((q) => (reveal ? q : { q: q.q, options: q.options })),
      theirs: done ? e.payload[o.id] : null,
    };
  }
  return {
    other: pub(o),
    commons: commons(me, o),
    hidden: hiddenCount(me, o),
    relation: relation(me, o),
    game: { type: e.game_type, payload },
    myAnswer: e[mine],
    theirAnswered: !!e[theirs],
    theirAnswer: done ? e[theirs] : null,
    done,
    points: e.points,
  };
}

export async function GET(req) {
  const code = new URL(req.url).searchParams.get('code');
  const r = await load(code);
  if (r.err) return r.err;
  const e = await getEnc(r.me, r.o);
  return j(view(r.me, r.o, e));
}

export async function POST(req) {
  const { code, answer } = await readJson(req);
  const r = await load(code);
  if (r.err) return r.err;
  const { me, o } = r;
  let e = await getEnc(me, o);
  const mine = e.a === me.id ? 'a_answer' : 'b_answer';
  if (!e[mine]) {
    if (!validAnswer(e.game_type, e.payload, me.id, answer)) return j({ error: 'invalid' }, 400);
    await db().from('encounters').update({ [mine]: answer }).eq('id', e.id).is(mine, null);
    e = await getEnc(me, o);
  }
  if (e.a_answer && e.b_answer && !e.completed_at) {
    const [a, b] = e.a === me.id ? [me, o] : [o, me];
    await db().from('encounters')
      .update({ completed_at: new Date().toISOString(), points: points(a, b) })
      .eq('id', e.id).is('completed_at', null);
    e = await getEnc(me, o);
  }
  return j(view(me, o, e));
}
