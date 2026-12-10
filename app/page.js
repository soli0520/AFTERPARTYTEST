'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Top, api } from './ui';

export default function Login() {
  const r = useRouter();
  const [nickname, setNickname] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { status, data } = await api('/api/login', { method: 'POST', body: JSON.stringify({ nickname, pin }) });
    setBusy(false);
    if (status === 200) r.push('/me'); else setErr(data.error || '로그인 실패');
  }

  return (
    <>
      <Top title="After Party" sub="2027.02.20 · 함께해 주셔서 고마워요" />
      <div className="wrap">
        <form className="card" onSubmit={submit}>
          <h2>다시 로그인</h2>
          <p className="muted">처음이라면 카톡으로 받은 <b>초대 링크</b>를 눌러 프로필부터 만들어 주세요. 로그인이 풀렸을 때만 프로필에 쓴 닉네임과 초대 카톡의 PIN을 입력하면 돼요.</p>
          <label htmlFor="nick">닉네임</label>
          <input id="nick" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={12} autoComplete="username" />
          <label htmlFor="pin">PIN (4자리 숫자)</label>
          <input id="pin" value={pin} onChange={(e) => setPin(e.target.value)} maxLength={4} inputMode="numeric" autoComplete="current-password" />
          {err && <p className="err">{err}</p>}
          <div style={{ marginTop: 16 }}><button className="btn" disabled={busy}>입장하기</button></div>
        </form>
        <a className="btn ghost" href="/rules">게임 룰북 먼저 보기</a>
      </div>
    </>
  );
}
