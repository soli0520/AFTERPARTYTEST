'use client';
import { useEffect, useState } from 'react';
import { Top, Nav, api, LoginNeeded } from '../ui';

export default function Result() {
  const [d, setD] = useState(null);
  useEffect(() => { (async () => {
    const { status, data } = await api('/api/result');
    setD(status === 401 ? { login: true } : data);
  })(); }, []);

  let body;
  if (!d) body = <p className="muted">불러오는 중…</p>;
  else if (d.login) body = <LoginNeeded />;
  else if (!d.open) body = <div className="card"><h2>아직 공개 전이에요</h2><p className="muted">{d.at ? new Date(d.at).toLocaleString('ko-KR') : ''}에 열려요.</p></div>;
  else if (!d.matches.length) body = <div className="card center"><h2>이번엔 서로 고른 분이 없었어요</h2><p className="muted">와주셔서 정말 고마워요. 즐거운 밤이었길 바라요!</p></div>;
  else body = (
    <>
      <div className="banner">서로 호감을 표시한 분이 {d.matches.length}명 있어요!</div>
      {d.matches.map((m, i) => (
        <div className="card" key={i}>
          <h2>{m.nickname}</h2>
          {m.intro && <p className="muted">“{m.intro}”</p>}
          <p style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{m.contact}</p>
        </div>
      ))}
      <p className="muted center">먼저 연락하는 쪽이 이깁니다 😉</p>
    </>
  );
  return (<><Top title="매칭 결과" /><div className="wrap">{body}</div><Nav /></>);
}
