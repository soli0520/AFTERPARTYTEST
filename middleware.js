import { NextResponse } from 'next/server';

// 카톡 내장 브라우저로 열리면 외부 브라우저(사파리/크롬)로 넘김 → 로그인 쿠키·카메라 문제 방지
export function middleware(req) {
  const ua = req.headers.get('user-agent') || '';
  if (/KAKAOTALK/i.test(ua)) {
    const target = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(req.url);
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<body style="font-family:sans-serif;padding:32px;text-align:center">
<p>외부 브라우저로 여는 중이에요…</p>
<p><a href="${target}">안 열리면 여기를 눌러주세요</a></p>
<script>location.href=${JSON.stringify(target)}</script></body>`;
    return new NextResponse(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!api|_next|favicon).*)'] };
