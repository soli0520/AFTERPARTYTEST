'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Top, Nav, api, LoginNeeded } from '../../ui';
import { regionName } from '@/lib/data';

const REL = {
  same: ['같은 지역에서 왔어요!', '동네 토크 게임'],
  near: ['가까운 지역이에요!', '밸런스 게임'],
  far: ['먼 지역에서 만났네요!', '상대 지역 퀴즈'],
  other: ['반가워요!', '밸런스 게임'],
};

export default function Person({ params }) {
  const code = params.code.toUpperCase();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);

  async function load() {
    const { status, data } = await api(`/api/encounter?code=${code}`);
    if (status !== 200) return setErr(data.error || 'error');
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

  let body;
  if (err === 'login') body = <LoginNeeded />;
  else if (err === 'my_profile') body = <Msg t="먼저 내 프로필을 완성해주세요" link="/me" l="프로필 작성" />;
  else if (err === 'other_profile') body = <Msg t="상대가 아직 프로필을 안 만들었어요" s="프로필 작성을 부탁하고 다시 찍어주세요." link="/scan" l="다시 찍기" />;
  else if (err === 'self') body = <Msg t="내 QR이에요 😉" s="다른 사람의 이름표를 찍어주세요." link="/scan" l="다시 찍기" />;
  else if (err === 'notfound') body = <Msg t="없는 코드예요" link="/scan" l="다시 찍기" />;
  else if (err) body = <Msg t="문제가 생겼어요" s="잠시 후 다시 시도해주세요." link="/scan" l="다시 찍기" />;
  else if (!d) body = <p className="muted">불러오는 중…</p>;
  else body = <Encounter d={d} submit={submit} />;

  return (
    <>
      <Top title={d ? d.other.nickname : '프로필'} sub={d ? REL[d.relation][0] : ''} />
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

function Encounter({ d, submit }) {
  const o = d.other;
  const hl = new Set(d.commons.map((c) => c.label));
  return (
    <>
      <div className="card">
        {d.commons.length > 0
          ? <div className="banner">공통점 {d.commons.length}개 · {d.commons.map((c) => c.label).join(', ')}</div>
          : <div className="banner">공통점 0개! 대신 게임을 끝내면 보너스 +2점</div>}
        {d.hidden > 0 && <p className="muted" style={{ margin: '4px 0 10px' }}>🔒 숨은 공통점이 {d.hidden}개 더 있어요. 대화로 찾아보세요! (좋아하는 음식 / 주말 루틴)</p>}
        <div style={{ marginTop: 8 }}>
          <span className={`tag ${hl.has(`${regionName(o.region)} 거주`) ? 'hl' : ''}`}>{regionName(o.region)}</span>
          <span className={`tag ${hl.has(o.age_band) ? 'hl' : ''}`}>{o.age_band}</span>
          <span className={`tag ${hl.has(o.relation) ? 'hl' : ''}`}>{o.relation}</span>
          {o.mbti && o.mbti !== '모름' && <span className={`tag ${hl.has(o.mbti) ? 'hl' : ''}`}>{o.mbti}</span>}
          {o.table_no && <span className="tag">{o.table_no}번 테이블</span>}
        </div>
        <div style={{ marginTop: 4 }}>{(o.tags || []).map((t) => <span key={t} className={`tag ${hl.has(t) ? 'hl' : ''}`}>#{t}</span>)}</div>
        {o.intro && <p style={{ margin: '8px 0 0' }}>“{o.intro}”</p>}
        {d.commons.some((c) => c.k === 'tag') && (
          <p className="muted" style={{ marginTop: 10 }}>💬 대화 시작: 최근에 제일 좋았던 <b>{d.commons.find((c) => c.k === 'tag').label}</b> 경험은?</p>
        )}
      </div>

      <div className="card">
        <h2>{REL[d.relation][1]}</h2>
        {d.done && <div className="banner">완료! 둘 다 +{d.points}점</div>}
        {d.game.type === 'local' && <Local d={d} submit={submit} />}
        {d.game.type === 'balance' && <Balance d={d} submit={submit} />}
        {d.game.type === 'quiz' && <Quiz d={d} submit={submit} />}
        {d.myAnswer && !d.done && (
          <p className="muted center" style={{ marginTop: 12 }}>
            {d.theirAnswered ? '마무리 중…' : `${o.nickname}님이 내 QR을 찍고 답하면 완료돼요. 내 QR을 보여주세요!`}
          </p>
        )}
        {!d.myAnswer && !d.theirAnswered && <p className="muted" style={{ marginTop: 10 }}>상대도 내 QR을 찍어야 해요. 둘 다 답하면 점수가 들어와요.</p>}
      </div>
      {d.done && <Link className="btn" href="/scan">다음 사람 찾으러 가기</Link>}
    </>
  );
}

function Choices({ qs, value, onPick, locked, theirs }) {
  return qs.map((q, i) => (
    <div key={i} style={{ marginBottom: 12 }}>
      <div style={{ fontWeight: 700, marginBottom: 6 }}>{q.q}</div>
      <div className="vs">
        {[q.a, q.b].map((txt, k) => (
          <button type="button" key={k} disabled={locked}
            className={`opt ${value[i] === k ? 'on' : ''}`} onClick={() => onPick(i, k)}>
            {txt}{theirs && theirs[i] === k ? ' · 상대' : ''}
          </button>
        ))}
      </div>
    </div>
  ));
}

function sync(a, b) {
  if (!a || !b) return 0;
  return Math.round((a.filter((v, i) => v === b[i]).length / a.length) * 100);
}

function Balance({ d, submit }) {
  const qs = d.game.payload.balance;
  const [v, setV] = useState(d.myAnswer?.balance || []);
  const locked = !!d.myAnswer;
  return (
    <>
      <Choices qs={qs} value={locked ? d.myAnswer.balance : v} locked={locked}
        theirs={d.done ? d.theirAnswer.balance : null}
        onPick={(i, k) => setV((p) => { const n = [...p]; n[i] = k; return n; })} />
      {d.done && <div className="big center" style={{ margin: '8px 0' }}>싱크로율 {sync(d.myAnswer.balance, d.theirAnswer.balance)}%</div>}
      {!locked && <button className="btn" disabled={v.filter((x) => x !== undefined).length < qs.length} onClick={() => submit({ balance: v })}>제출</button>}
    </>
  );
}

function Local({ d, submit }) {
  const p = d.game.payload;
  const [pick, setPick] = useState('');
  const [v, setV] = useState([]);
  const locked = !!d.myAnswer;
  return (
    <>
      <label htmlFor="pk">{p.region}에서 상대에게 추천하고 싶은 맛집이나 장소</label>
      {locked
        ? <p style={{ margin: 0 }}>나: <b>{d.myAnswer.pick}</b>{d.done && <><br />상대: <b>{d.theirAnswer.pick}</b></>}</p>
        : <input id="pk" value={pick} onChange={(e) => setPick(e.target.value)} maxLength={60} placeholder="예: 천호동 OO 쭈꾸미" />}
      <div style={{ height: 12 }} />
      <Choices qs={p.balance} value={locked ? d.myAnswer.balance : v} locked={locked}
        theirs={d.done ? d.theirAnswer.balance : null}
        onPick={(i, k) => setV((x) => { const n = [...x]; n[i] = k; return n; })} />
      {d.done && <p className="muted center">다음에 서로 추천한 곳 가보기로 약속해 보세요 😊</p>}
      {!locked && <button className="btn" disabled={!pick.trim() || v.filter((x) => x !== undefined).length < p.balance.length} onClick={() => submit({ pick, balance: v })}>제출</button>}
    </>
  );
}

function Quiz({ d, submit }) {
  const qs = d.game.payload.mine;
  const [v, setV] = useState([]);
  const locked = !!d.myAnswer;
  const mine = locked ? d.myAnswer.quiz : v;
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>{d.other.nickname}님 지역({regionName(d.other.region)})에 대한 문제예요. 맞히고 나서 "진짜야?" 물어보세요!</p>
      {qs.map((q, i) => (
        <div key={i} style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 700 }}>{q.q}</div>
          {q.options.map((opt, k) => {
            let cls = mine[i] === k ? 'on' : '';
            if (locked && q.answer !== undefined) cls = k === q.answer ? 'right' : mine[i] === k ? 'wrong' : '';
            return (
              <button type="button" key={k} disabled={locked} className={`opt ${cls}`}
                onClick={() => setV((x) => { const n = [...x]; n[i] = k; return n; })}>{opt}</button>
            );
          })}
        </div>
      ))}
      {d.done && d.game.payload.theirs && (
        <p className="center" style={{ fontWeight: 700 }}>
          상대는 내 지역 문제를 {d.game.payload.theirs.filter((q, i) => q.answer === d.theirAnswer.quiz[i]).length}/{d.game.payload.theirs.length} 맞혔어요
        </p>
      )}
      {!locked && <button className="btn" disabled={v.filter((x) => x !== undefined).length < qs.length} onClick={() => submit({ quiz: v })}>제출</button>}
    </>
  );
}
