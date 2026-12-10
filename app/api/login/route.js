import { NextResponse } from 'next/server';
import { clearFails, clientIp, db, lockedFor, lockMsg, readJson, recordFail, setSession } from '@/lib/server';

export const dynamic = 'force-dynamic';

// 닉네임 + PIN 으로 재로그인 (처음엔 초대 링크로 들어와 프로필에서 닉네임을 정함)
// 같은 기기(IP) 또는 같은 닉네임으로 10회 틀리면 3분 잠금
export async function POST(req) {
  const { nickname, pin } = await readJson(req);
  const nick = String(nickname || '').trim();
  const p = String(pin || '').trim();
  if (!nick || !p) return NextResponse.json({ error: '닉네임과 PIN을 입력해주세요' }, { status: 400 });

  const keys = [`login:ip:${clientIp(req)}`, `login:nick:${nick}`];
  const wait = await lockedFor(keys);
  if (wait) return NextResponse.json({ error: lockMsg(wait), wait }, { status: 429 });

  const { data } = await db().from('guests').select('token,pin').eq('nickname', nick).maybeSingle();
  if (!data || !data.pin || data.pin !== p) {
    await recordFail(keys);
    const after = await lockedFor(keys);
    return NextResponse.json(
      after ? { error: lockMsg(after), wait: after } : { error: '닉네임 또는 PIN이 맞지 않아요' },
      { status: after ? 429 : 401 },
    );
  }
  await clearFails(keys);
  return setSession(NextResponse.json({ ok: true }), data.token);
}
