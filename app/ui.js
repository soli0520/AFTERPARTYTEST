'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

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
    <>
      <PingWatcher />
      <nav className="nav">
        {items.map(([href, label]) => (
          <Link key={href} href={href} className={p === href ? 'on' : ''}>{label}</Link>
        ))}
      </nav>
    </>
  );
}

// 상대가 내 QR을 찍으면 3초 안에 내 화면도 게임으로. 프로필 수정 중이거나 다른 게임 중이면 알림만.
const SEEN = 'ap_seen_pings';
const readSeen = () => { try { return JSON.parse(sessionStorage.getItem(SEEN) || '[]'); } catch { return []; } };
function PingWatcher() {
  const p = usePathname();
  const r = useRouter();
  const [ping, setPing] = useState(null);
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      const { status, data } = await api('/api/pending');
      if (stop || status !== 200 || !data.ping) return;
      const pg = data.ping;
      if (readSeen().includes(pg.id)) return;
      try { sessionStorage.setItem(SEEN, JSON.stringify([...readSeen(), pg.id].slice(-50))); } catch {}
      const onGame = p.startsWith('/p/');
      if (onGame && p.slice(3).toUpperCase() === pg.code) return;
      if (p === '/me' || onGame) setPing(pg);
      else r.push(`/p/${pg.code}`);
    };
    tick();
    const t = setInterval(tick, 3000);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', vis);
    return () => { stop = true; clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [p]);
  if (!ping) return null;
  return (
    <div className="ping" role="status">
      <span>🔔 <b>{ping.nickname}</b>님이 내 QR을 찍었어요!</span>
      <Link className="btn" href={`/p/${ping.code}`} onClick={() => setPing(null)} style={{ width: 'auto', minHeight: 40 }}>게임 시작</Link>
      <button className="ping-x" onClick={() => setPing(null)} aria-label="알림 닫기">×</button>
    </div>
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
