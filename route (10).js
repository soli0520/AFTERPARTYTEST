import { NextResponse } from 'next/server';
import { db, readJson, setSession } from '@/lib/server';

export const dynamic = 'force-dynamic';

// 이름표 코드 + PIN 으로 재로그인 (다른 브라우저에서 열렸을 때)
export async function POST(req) {
  const { code, pin } = await readJson(req);
  if (!code || !pin) return NextResponse.json({ error: '코드와 PIN을 입력해주세요' }, { status: 400 });
  const { data } = await db().from('guests').select('token,pin')
    .eq('code', String(code).trim().toUpperCase()).maybeSingle();
  if (!data || data.pin !== String(pin).trim()) {
    return NextResponse.json({ error: '코드 또는 PIN이 맞지 않아요' }, { status: 401 });
  }
  return setSession(NextResponse.json({ ok: true }), data.token);
}
