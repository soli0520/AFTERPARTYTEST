'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Top, Nav, api, LoginNeeded } from '../ui';
import { regionName } from '@/lib/data';

const fmt = (iso) => iso ? new Date(iso).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

export default function Like() {
  const [d, setD] = useState(null);
  const [sel, setSel] = useState([]);
  const [msg, setMsg] = useState({});

  useEffect(() => { (async () => {
    const { status, data } = await api('/api/like');
    if (status === 401) return setD({ login: true });
    setD(data); setSel(data.selected || []);
  })(); }, []);

  const toggle = (id) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : s.length >= 3 ? s : [...s, id]);

  async function save() {
    setMsg({});
    const { status, data } = await api('/api/like', { method: 'POST', body: JSON.stringify({ ids: sel }) });
    setMsg(status === 200 ? { ok: '저장했어요. 마감 전까지 언제든 바꿀 수 있어요.' } : { err: data.error || '저장 실패' });
  }

  let body;
  if (!d) body = <p className="muted">불러오는 중…</p>;
  else if (d.login) body = <LoginNeeded />;
  else if (d.resultOpen) body = (
    <div className="card center"><h2>결과가 공개됐어요!</h2><Link className="btn gold" href="/result">결과 보기</Link></div>
  );
  else if (!d.optIn) body = (
    <div className="card"><h2>호감 표시는 선택 참여예요</h2>
      <p className="muted">참여하려면 내 프로필에서 "솔로예요, 참여할게요"를 체크하고 연락처를 적어주세요.</p>
      <Link className="btn ghost" href="/me">프로필로</Link></div>
  );
  else if (!d.likeOpen) body = (
    <div className="card"><h2>아직 열리지 않았어요</h2><p className="muted">{fmt(d.likeAt)}부터 고를 수 있어요. 그 전에 많은 사람과 게임해 두세요!</p></div>
  );
  else body = (
    <div className="card">
      <h2>다시 만나고 싶은 사람 (최대 3명)</h2>
      <p className="muted">게임을 함께한 사람 중에서만 고를 수 있어요. <b>서로 고른 경우에만</b> {fmt(d.resultAt)}에 연락처가 공개되고, 한쪽만 고른 건 아무도 몰라요.</p>
      {!d.candidates.length && <p>아직 후보가 없어요. QR 게임을 먼저 해보세요!</p>}
      {d.candidates.map((c) => (
        <button key={c.id} type="button" className={`opt ${sel.includes(c.id) ? 'on' : ''}`} onClick={() => toggle(c.id)}>
          {sel.includes(c.id) ? '♥ ' : ''}<b>{c.nickname}</b> <span className="muted">· {regionName(c.region)} · {c.age_band}</span>
          {c.intro && <div className="muted">“{c.intro}”</div>}
        </button>
      ))}
      {msg.err && <p className="err">{msg.err}</p>}
      {msg.ok && <p className="okmsg">{msg.ok}</p>}
      {d.candidates.length > 0 && <div style={{ marginTop: 12 }}><button className="btn" onClick={save}>저장 ({sel.length}/3)</button></div>}
    </div>
  );

  return (<><Top title="호감 표시" sub="한쪽만 고르면 아무도 몰라요" /><div className="wrap">{body}</div><Nav /></>);
}
