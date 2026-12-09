import { NextResponse } from 'next/server';
import { db, setSession } from '@/lib/server';

export const dynamic = 'force-dynamic';

// 개인 초대 링크: /i/{token} → 로그인 쿠키 심고 /me 로
export async function GET(req, { params }) {
  const { data } = await db().from('guests').select('token').eq('token', params.token).maybeSingle();
  if (!data) return NextResponse.redirect(new URL('/?invalid=1', req.url));
  return setSession(NextResponse.redirect(new URL('/me', req.url)), data.token);
}
