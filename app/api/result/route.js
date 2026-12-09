import { db, getMe, j, windows } from '@/lib/server';

export const dynamic = 'force-dynamic';

// 결과 공개 시각 이후, 서로 고른 경우만 연락처 공개
export async function GET() {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  const w = windows();
  if (!w.resultOpen) return j({ open: false, at: w.resultAt });
  const { data: out } = await db().from('likes').select('to_id').eq('from_id', me.id);
  const ids = (out || []).map((l) => l.to_id);
  if (!ids.length) return j({ open: true, matches: [] });
  const { data: back } = await db().from('likes').select('from_id').eq('to_id', me.id).in('from_id', ids);
  const mutual = (back || []).map((l) => l.from_id);
  if (!mutual.length) return j({ open: true, matches: [] });
  const { data: gs } = await db().from('guests').select('nickname,intro,contact').in('id', mutual);
  return j({ open: true, matches: gs || [] });
}
