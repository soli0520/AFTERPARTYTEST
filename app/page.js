'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Top, api } from './ui';

export default function Login() {
  const r = useRouter();
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { status, data } = await api('/api/login', { method: 'POST', body: JSON.stringify({ code, pin }) });
    setBusy(false);
    if (status === 200) r.push('/me'); else setErr(data.error || '로그인 실패');
  }

  return (
    <>
      <Top title="After Party" sub="2027.02.20 · 함께해 주셔서 고마워요" />
      <div className="wrap">
        <form className="card" onSubmit={submit}>
          <h2>로그인</h2>
          <p className="muted">보통은 카톡으로 받은 초대 링크만 누르면 자동 로그인돼요. 다른 브라우저에서 열렸을 때만 아래에 입력하세요.</p>
          <label htmlFor="code">이름표 코드 (4자리)</label>
          <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={4} autoCapitalize="characters" />
          <label htmlFor="pin">PIN (4자리 숫자)</label>
          <input id="pin" value={pin} onChange={(e) => setPin(e.target.value)} maxLength={4} inputMode="numeric" />
          {err && <p className="err">{err}</p>}
          <div style={{ marginTop: 16 }}><button className="btn" disabled={busy}>입장하기</button></div>
        </form>
      </div>
    </>
  );
}
