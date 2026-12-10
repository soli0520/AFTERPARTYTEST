'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Top, Nav, api, LoginNeeded } from '../../ui';
import { REL, Encounter } from '../../games';


export default function Person({ params }) {
  const code = params.code.toUpperCase();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [lockMsg, setLockMsg] = useState('');

  async function load() {
    const { status, data } = await api(`/api/encounter?code=${code}`);
    if (status !== 200) { setLockMsg(data.message || ''); return setErr(data.error || 'error'); }
    setErr(null); setD(data);
  }
  useEffect(() => { load(); }, [code]);

  // 내가 답했고 상대를 기다리는 중이면 3초마다 확인
  useEffect(() => {
    if (!d || !d.myAnswer || d.done) return;
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [d?.myAnswer, d?.done]);

  async function submit(answer) {
    const { status, data } = await api('/api/encounter', { method: 'POST', body: JSON.stringify({ code, answer }) });
    if (status === 200) setD(data); else alertErr(data.error);
  }
  const alertErr = (e) => setErr(e || 'error');

  async function detect(field, value) {
    const { status, data } = await api('/api/encounter', { method: 'POST', body: JSON.stringify({ code, detect: { field, value } }) });
    if (status === 200) { setD(data); return data; }
    return null;
  }

  let body;
  if (err === 'login') body = <LoginNeeded />;
  else if (err === 'my_profile') body = <Msg t="먼저 내 프로필을 완성해주세요" link="/me" l="프로필 작성" />;
  else if (err === 'other_profile') body = <Msg t="상대가 아직 프로필을 안 만들었어요" s="프로필 작성을 부탁하고 다시 찍어주세요." link="/scan" l="다시 찍기" />;
  else if (err === 'self') body = <Msg t="내 QR이에요 😉" s="다른 사람의 이름표를 찍어주세요." link="/scan" l="다시 찍기" />;
  else if (err === 'tp_missing') body = <Msg t="이심전심 답이 비어 있어요" s="프로필에서 이심전심 질문에 먼저 답하고 다시 들어와 주세요." link="/me" l="프로필로" />;
  else if (err === 'locked') body = <Msg t="잠시 잠겼어요" s={lockMsg} link="/me" l="내 프로필로" />;
  else if (err === 'notfound') body = <Msg t="없는 코드예요" link="/scan" l="다시 찍기" />;
  else if (err) body = <Msg t="문제가 생겼어요" s="잠시 후 다시 시도해주세요." link="/scan" l="다시 찍기" />;
  else if (!d) body = <p className="muted">불러오는 중…</p>;
  else body = <Encounter d={d} submit={submit} detect={detect} />;

  return (
    <>
      <Top title={d ? d.other.nickname : '프로필'} sub={d ? REL[d.relation] : ''} />
      <div className="wrap">{body}</div>
      <Nav />
    </>
  );
}

function Msg({ t, s, link, l }) {
  return (
    <div className="card center">
      <h2>{t}</h2>{s && <p className="muted">{s}</p>}
      <Link className="btn" href={link}>{l}</Link>
    </div>
  );
}

