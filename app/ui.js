'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Top({ title, sub }) {
  return (
    <div className="top"><div className="wrap">
      <h1>{title}</h1>{sub && <p>{sub}</p>}
    </div></div>
  );
}

export function Nav() {
  const p = usePathname();
  const items = [['/me', '내 프로필'], ['/scan', 'QR 찍기'], ['/rank', '랭킹'], ['/like', '호감'], ['/rules', '룰북']];
  return (
    <nav className="nav">
      {items.map(([href, label]) => (
        <Link key={href} href={href} className={p === href ? 'on' : ''}>{label}</Link>
      ))}
    </nav>
  );
}

export async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(opts.headers || {}) },
    cache: 'no-store',
  });
  let data = {};
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

export function LoginNeeded() {
  return (
    <div className="card center">
      <h2>로그인이 필요해요</h2>
      <p className="muted">카톡으로 받은 초대 링크를 다시 누르거나, 닉네임과 PIN으로 로그인하세요.</p>
      <Link className="btn" href="/">닉네임으로 로그인</Link>
    </div>
  );
}
