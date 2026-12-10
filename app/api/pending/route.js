import { db, getMe, j } from '@/lib/server';

export const dynamic = 'force-dynamic';

const PING_WINDOW_MS = 3 * 60 * 1000; // 상대가 나를 찍은 지 3분 안이면 내 화면을 게임으로 넘김

// ping: 방금 누가 나를 찍었는지 (자동 이동용) / waiting: 아직 내가 답 안 한 게임 목록
export async function GET() {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  const { data: enc } = await db().from('encounters')
    .select('id,a,b,payload,a_answer,b_answer,created_at')
    .is('completed_at', null).or(`a.eq.${me.id},b.eq.${me.id}`);
  const open = (enc || []).filter((e) => !(e.a === me.id ? e.a_answer : e.b_answer));
  if (!open.length) return j({ ping: null, waiting: [] });

  const otherId = (e) => (e.a === me.id ? e.b : e.a);
  const { data: gs } = await db().from('guests').select('id,code,nickname').in('id', open.map(otherId));
  const byId = Object.fromEntries((gs || []).map((g) => [g.id, g]));

  const since = Date.now() - PING_WINDOW_MS;
  const fresh = open
    .filter((e) => e.payload?.by && e.payload.by !== me.id && Date.parse(e.created_at) >= since)
    .sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at))[0];
  const ping = fresh && byId[otherId(fresh)] ? { id: fresh.id, code: byId[otherId(fresh)].code, nickname: byId[otherId(fresh)].nickname } : null;

  const waiting = open
    .map((e) => byId[otherId(e)] && { code: byId[otherId(e)].code, nickname: byId[otherId(e)].nickname, theyStarted: e.payload?.by !== me.id })
    .filter(Boolean);
  return j({ ping, waiting });
}
