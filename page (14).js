'use client';
import { useEffect, useState } from 'react';
import { Nav, api } from '../ui';

// TV에 띄우는 화면: /rank?tv=1 이면 하단 메뉴 없이 크게
export default function Rank() {
  const [d, setD] = useState(null);
  const [tv, setTv] = useState(false);

  useEffect(() => {
    setTv(new URLSearchParams(location.search).has('tv'));
    const load = async () => { const { status, data } = await api('/api/rank'); if (status === 200) setD(data); };
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const max = Math.max(1, ...(d?.top || []).map((r) => r.score));
  const medal = ['🥇', '🥈', '🥉', '4', '5'];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--green)', color: '#fff' }}>
      <div className="wrap" style={{ maxWidth: tv ? 1100 : 520, paddingTop: tv ? 48 : 28 }}>
        <h1 style={{ margin: 0, fontSize: tv ? 56 : 28, letterSpacing: '-0.02em' }}>실시간 랭킹</h1>
        <p style={{ opacity: .75, fontSize: tv ? 24 : 14, margin: '6px 0 24px' }}>
          {d ? `${d.players}명 참여 · ${d.games}번의 만남` : '불러오는 중…'} · 5명 음료 · 10명 추첨권 · TOP 3 시상
        </p>
        {(d?.top || []).map((r, i) => (
          <div key={i} style={{ background: 'rgba(255,255,255,.08)', borderRadius: 16, padding: tv ? '22px 28px' : '14px 16px', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: tv ? 38 : 20, fontWeight: 800 }}>
              <span style={{ width: tv ? 60 : 32, textAlign: 'center' }}>{medal[r.rank - 1] || r.rank}</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.nickname}</span>
              <span style={{ whiteSpace: 'nowrap' }}>{r.score}점</span>
            </div>
            <div className="bar" style={{ marginTop: 10, background: 'rgba(255,255,255,.15)' }}><i style={{ width: `${(r.score / max) * 100}%` }} /></div>
            <div style={{ opacity: .7, fontSize: tv ? 20 : 13, marginTop: 6 }}>{r.count}명과 만남</div>
          </div>
        ))}
        {d && !d.top.length && <p style={{ opacity: .8 }}>아직 완료된 게임이 없어요. 첫 번째 주인공이 되어보세요!</p>}
      </div>
      {!tv && <Nav />}
    </div>
  );
}
