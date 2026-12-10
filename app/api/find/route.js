import { clearFails, db, getMe, j, lockedFor, lockMsg } from '@/lib/server';
import { recordFail } from '@/lib/server';

export const dynamic = 'force-dynamic';

// QR이 안 찍힐 때: 상대 닉네임으로 찾기 → 내부 코드로 연결. 없는 닉네임 10회면 3분 잠금
export async function GET(req) {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  const nick = (new URL(req.url).searchParams.get('nickname') || '').trim();
  if (!nick) return j({ error: '닉네임을 입력해주세요' }, 400);
  const keys = [`scan:${me.id}`];
  const wait = await lockedFor(keys);
  if (wait) return j({ error: lockMsg(wait) }, 429);
  const { data } = await db().from('guests').select('code').eq('nickname', nick).eq('profile_done', true).maybeSingle();
  if (!data) {
    await recordFail(keys);
    const after = await lockedFor(keys);
    return j({ error: after ? lockMsg(after) : '그 닉네임을 찾지 못했어요. 띄어쓰기까지 정확히 입력해주세요' }, after ? 429 : 404);
  }
  await clearFails(keys);
  return j({ code: data.code });
}
