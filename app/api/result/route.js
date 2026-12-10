import { db, getMe, j, windows } from '@/lib/server';
import { MATCH_MIN_TOKENS } from '@/lib/data';

export const dynamic = 'force-dynamic';

// 결과 공개 시각 이후: 서로 MATCH_MIN_TOKENS개 이상 준 경우만 연락처 공개. 받은 토큰 합계는 본인만 봄
export async function GET() {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  const w = await windows();
  if (!w.resultOpen) return j({ open: false, at: w.resultAt });
  const [{ data: out }, { data: inc }] = await Promise.all([
    db().from('likes').select('to_id,tokens').eq('from_id', me.id),
    db().from('likes').select('from_id,tokens').eq('to_id', me.id),
  ]);
  const gave = Object.fromEntries((out || []).map((l) => [l.to_id, l.tokens || 1]));
  const received = (inc || []).reduce((s, l) => s + (l.tokens || 1), 0);
  const mutual = (inc || [])
    .filter((l) => (l.tokens || 1) >= MATCH_MIN_TOKENS && (gave[l.from_id] || 0) >= MATCH_MIN_TOKENS)
    .map((l) => ({ id: l.from_id, sum: l.tokens + gave[l.from_id] }));
  if (!mutual.length) return j({ open: true, received, matches: [] });
  const { data: gs } = await db().from('guests').select('id,nickname,intro,contact').in('id', mutual.map((m) => m.id));
  const byId = Object.fromEntries((gs || []).map((g) => [g.id, g]));
  const matches = mutual.sort((a, b) => b.sum - a.sum)
    .map((m) => byId[m.id] && { nickname: byId[m.id].nickname, intro: byId[m.id].intro, contact: byId[m.id].contact })
    .filter(Boolean);
  return j({ open: true, received, matches });
}
