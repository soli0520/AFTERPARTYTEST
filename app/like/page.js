'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Top, Nav, api, LoginNeeded } from '../ui';
import { regionName, MATCH_MIN_TOKENS } from '@/lib/data';

const fmt = (iso) => iso ? new Date(iso).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

export default function Like() {
  const [d, setD] = useState(null);
  const [alloc, setAlloc] = useState({});
  const [msg, setMsg] = useState({});

  useEffect(() => { (async () => {
    const { status, data } = await api('/api/like');
    if (status === 401) return setD({ login: true });
    setD(data); setAlloc(data.alloc || {});
  })(); }, []);

  const total = d?.total || 3;
  const used = Object.values(alloc).reduce((s, n) => s + n, 0);
  const left = total - used;
  const change = (id, delta) => setAlloc((p) => {
    const n = Math.max(0, (p[id] || 0) + delta);
    if (delta > 0 && left <= 0) return p;
    const next = { ...p, [id]: n };
    if (!n) delete next[id];
    return next;
  });

  async function save() {
    setMsg({});
    const { status, data } = await api('/api/like', { method: 'POST', body: JSON.stringify({ alloc }) });
    setMsg(status === 200 ? { ok: '저장했어요. 마감 전까지 언제든 바꿀 수 있어요.' } : { err: data.error || '저장 실패' });
  }

  let body;
  if (!d) body = <p className="muted">불러오는 중…</p>;
  else if (d.login) body = <LoginNeeded />;
  else if (d.resultOpen) body = (
    <div className="card center"><h2>결과가 공개됐어요!</h2><Link className="btn gold" href="/result">결과 보기</Link></div>
  );
  else if (!d.optIn) body = (
    <div className="card"><h2>호감 토큰은 선택 참여예요</h2>
      <p className="muted">참여하려면 내 프로필에서 "솔로예요, 참여할게요"를 체크하고 연락처를 적어주세요.</p>
      <Link className="btn ghost" href="/me">프로필로</Link></div>
  );
  else if (!d.likeOpen) body = (
    <div className="card"><h2>아직 열리지 않았어요</h2><p className="muted">{fmt(d.likeAt)}부터 토큰을 줄 수 있어요. 그 전에 많은 사람과 게임해 두세요!</p></div>
  );
  else body = (
    <>
      <div className="card">
        <h2>🪙 호감 토큰 {total}개를 나눠주세요</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          게임을 함께한 사람에게 마음 가는 만큼 주세요. 한 사람에게 {total}개를 몰아줘도 돼요.
          {MATCH_MIN_TOKENS > 1 ? <> <b>서로 {MATCH_MIN_TOKENS}개 이상</b> 주고받은</> : <> <b>서로 토큰을 주고받은</b></>} 경우에만 {fmt(d.resultAt)}에 연락처가 공개돼요.
          누가 몇 개 줬는지는 아무도 몰라요.
        </p>
        <div className="row" style={{ alignItems: 'center' }}>
          <div className="big">{left}<span style={{ fontSize: 18 }}> / {total}</span></div>
          <div className="muted">남은 토큰</div>
        </div>
        <div className="bar" style={{ marginTop: 10 }}><i style={{ width: `${(used / total) * 100}%` }} /></div>
      </div>

      {!d.candidates.length && <div className="card"><p style={{ margin: 0 }}>아직 줄 수 있는 사람이 없어요. QR 게임을 먼저 해보세요!</p></div>}
      {d.candidates.map((c) => {
        const n = alloc[c.id] || 0;
        return (
          <div className="card" key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '10px 0' }}>
            <div style={{ flex: 1 }}>
              <b>{c.nickname}</b> <span className="muted">· {regionName(c.region)} · {c.age_band}</span>
              {c.intro && <div className="muted">“{c.intro}”</div>}
              <div style={{ marginTop: 4, letterSpacing: 2 }}>{'🪙'.repeat(n) || <span className="muted">-</span>}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button className="chip" style={{ width: 44, height: 44, padding: 0, fontSize: 20 }} onClick={() => change(c.id, -1)} disabled={!n} aria-label={`${c.nickname} 토큰 빼기`}>−</button>
              <b style={{ width: 24, textAlign: 'center', fontSize: 18 }}>{n}</b>
              <button className="chip" style={{ width: 44, height: 44, padding: 0, fontSize: 20 }} onClick={() => change(c.id, 1)} disabled={left <= 0} aria-label={`${c.nickname} 토큰 주기`}>+</button>
            </div>
          </div>
        );
      })}
      {msg.err && <p className="err">{msg.err}</p>}
      {msg.ok && <p className="okmsg">{msg.ok}</p>}
      {d.candidates.length > 0 && <button className="btn" onClick={save}>저장 ({used}/{total})</button>}
    </>
  );

  return (<><Top title="호감 토큰" sub="누가 몇 개 줬는지는 아무도 몰라요" /><div className="wrap">{body}</div><Nav /></>);
}
