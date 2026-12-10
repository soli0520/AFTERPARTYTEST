'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { IMPRESSIONS, DATE_COURSE, COMMON_SECONDS, COMMON_MAX, COMMON_GOAL, regionName } from '@/lib/data';
import { DETECT, DETECT_TRIES, tpId } from '@/lib/game';

export const REL = {
  same: '같은 지역에서 왔어요!',
  near: '가까운 지역이에요!',
  far: '먼 지역에서 만났네요!',
  other: '반가워요!',
};
const TITLE = {
  impression: '첫인상 게임',
  telepathy: '이심전심',
  quiz: '상대 지역 퀴즈',
  reaction: '반응속도 대결',
  lie: '거짓말 탐지기',
  aboutme: '나를 맞혀봐',
  debate: '나를 맞혀봐',
  datecourse: '데이트 코스 궁합',
  common: '60초 공통점 찾기',
};
const roundTitle = (r) => (r.type === 'telepathy' && r.local ? '이심전심 · 동네편' : TITLE[r.type]);
const MBTI_PAIRS = [['E', 'I'], ['S', 'N'], ['T', 'F'], ['J', 'P']];
const filled = (arr, n) => arr.filter((x) => x !== undefined && x !== null).length === n;
const setAt = (setter, i, v) => setter((p) => { const n = [...p]; n[i] = v; return n; });

export function Encounter({ d, submit, detect }) {
  const o = d.other;
  const hl = new Set(d.commons.map((c) => c.label));
  return (
    <>
      <div className="card">
        {d.commons.length > 0
          ? <div className="banner">공통점 {d.commons.length}개 · {d.commons.map((c) => c.label).join(', ')}</div>
          : <div className="banner">공통점 0개! 대신 게임을 끝내면 보너스 +2점</div>}
        {d.hidden > 0 && <p className="muted" style={{ margin: '4px 0 10px' }}>🔒 숨은 공통점이 {d.hidden}개 더 있어요. 게임 끝나고 탐정 게임에서 찾아보세요!</p>}
        <div style={{ marginTop: 8 }}>
          <span className={`tag ${hl.has(`${regionName(o.region)} 거주`) ? 'hl' : ''}`}>{regionName(o.region)}</span>
          <span className={`tag ${hl.has(o.age_band) ? 'hl' : ''}`}>{o.age_band}</span>
          <span className={`tag ${hl.has(o.relation) ? 'hl' : ''}`}>{o.relation}</span>
          {o.mbti && o.mbti !== '모름' && <span className={`tag ${hl.has(o.mbti) ? 'hl' : ''}`}>{o.mbti}</span>}
          {o.table_no && <span className="tag">{o.table_no}번 테이블</span>}
        </div>
        <div style={{ marginTop: 4 }}>{(o.tags || []).map((t) => <span key={t} className={`tag ${hl.has(t) ? 'hl' : ''}`}>#{t}</span>)}</div>
        {o.intro && <p style={{ margin: '8px 0 0' }}>“{o.intro}”</p>}
        {o.fav_youtube && <p style={{ margin: '6px 0 0' }}>📺 최애 유튜브: <b>{o.fav_youtube}</b></p>}
        {d.commons.some((c) => c.k === 'tag') && (
          <p className="muted" style={{ marginTop: 10 }}>💬 대화 시작: 최근에 제일 좋았던 <b>{d.commons.find((c) => c.k === 'tag').label}</b> 경험은?</p>
        )}
      </div>

      {!d.myAnswer && <Play d={d} submit={submit} />}

      {d.myAnswer && !d.done && (
        <div className="card center">
          <h2>답 제출 완료!</h2>
          <p className="muted">{d.theirAnswered ? '결과 계산 중…' : `${o.nickname}님 화면에도 게임이 떠 있어요. ${o.nickname}님이 끝내면 결과가 공개돼요!`}</p>
        </div>
      )}

      {d.done && (
        <>
          <div className="banner center" style={{ fontSize: 18 }}>완료! 둘 다 +{d.points}점</div>
          {d.rounds.map((r, i) => (
            <div className="card" key={i}>
              <h2>{i + 1}라운드 · {roundTitle(r)}</h2>
              <Result r={r} mine={d.myAnswer[i]} theirs={d.theirAnswer[i]} d={d} />
            </div>
          ))}
          {d.detect && detect && <Detective d={d} detect={detect} />}
          {!d.test && <Link className="btn" href="/scan">다음 사람 찾으러 가기</Link>}
        </>
      )}
    </>
  );
}

// ---------- 플레이 ----------
function Play({ d, submit }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const r = d.rounds[step];
  const next = (ans) => {
    const all = [...answers];
    all[step] = ans;
    setAnswers(all);
    if (step + 1 < d.rounds.length) setStep(step + 1); else submit(all);
  };
  const props = { r, nick: d.other.nickname, onDone: next, myTp: d.myTp || {} };
  return (
    <div className="card">
      <p className="muted" style={{ margin: 0 }}>{step + 1} / {d.rounds.length} 라운드</p>
      <h2>{roundTitle(r)}</h2>
      <div key={step}>
      {r.type === 'impression' && <ImpressionIn {...props} />}
      {r.type === 'telepathy' && <TelepathyIn {...props} />}
      {r.type === 'quiz' && <QuizIn {...props} region={regionName(d.other.region)} />}
      {r.type === 'reaction' && <ReactionIn {...props} />}
      {r.type === 'lie' && <LieIn {...props} />}
      {(r.type === 'aboutme' || r.type === 'debate') && <DebateIn {...props} />}
      {r.type === 'datecourse' && <CourseIn {...props} />}
      {r.type === 'common' && <CommonIn {...props} />}
      </div>
    </div>
  );
}

function NextBtn({ ok, onClick, last }) {
  return <div style={{ marginTop: 14 }}><button className="btn" disabled={!ok} onClick={onClick}>{last ? '제출' : '다음'}</button></div>;
}

function ImpressionIn({ nick, onDone }) {
  const [kw, setKw] = useState([]);
  const [mb, setMb] = useState([]);
  const toggle = (i) => setKw((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length >= 2 ? p : [...p, i]));
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>{nick}님의 첫인상 키워드 2개를 골라주세요. 상대도 나를 골라요!</p>
      <div className="chips">
        {IMPRESSIONS.map((t, i) => <button key={t} type="button" className={`chip ${kw.includes(i) ? 'on' : ''}`} onClick={() => toggle(i)}>{t}</button>)}
      </div>
      <label>{nick}님의 MBTI는? (찍어보세요)</label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {MBTI_PAIRS.map((pair, i) => (
          <div key={i} style={{ display: 'grid', gap: 6 }}>
            {pair.map((ch) => <button key={ch} type="button" className={`opt ${mb[i] === ch ? 'on' : ''}`} style={{ margin: 0, textAlign: 'center' }} onClick={() => setAt(setMb, i, ch)}>{ch}</button>)}
          </div>
        ))}
      </div>
      <NextBtn ok={kw.length === 2 && filled(mb, 4)} onClick={() => onDone({ kw, mbti: mb.join('') })} />
    </>
  );
}

function Opts({ options, value, onPick, cols = 2 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gap: 6 }}>
      {options.map((t, k) => <button key={k} type="button" className={`opt ${value === k ? 'on' : ''}`} style={{ margin: 0 }} onClick={() => onPick(k)}>{t}</button>)}
    </div>
  );
}

function TelepathyIn({ r, nick, onDone, myTp }) {
  const [guess, setGuess] = useState([]);
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}><b>{nick}님이 프로필에서 뭘 골랐을지</b> 맞혀보세요. 내 답은 프로필에 미리 적어둔 걸로 들어가요.</p>
      {r.qs.map((q, i) => {
        const my = myTp[tpId(q)];
        return (
          <div key={i} style={{ marginBottom: 18 }}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Q{i + 1}. {q.q}</div>
            <Opts options={q.o} value={guess[i]} onPick={(k) => setAt(setGuess, i, k)} />
            {Number.isInteger(my) && <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>내 답: {q.o[my]}</div>}
          </div>
        );
      })}
      <NextBtn ok={filled(guess, r.qs.length)} onClick={() => onDone({ guess })} last />
    </>
  );
}

function DebateIn({ r, nick, onDone, myTp }) {
  const [guess, setGuess] = useState([]);
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}><b>{nick}님은 어떤 사람일까요?</b> 첫인상으로 찍어보세요. 내 답은 프로필에서 미리 고른 걸로 들어가요.</p>
      {r.qs.map((q, i) => {
        const my = myTp[tpId(q)];
        return (
          <div key={i} style={{ marginBottom: 18 }}>
            <div style={{ fontWeight: 800, marginBottom: 6 }}>{q.q}</div>
            <Opts options={q.o} value={guess[i]} onPick={(k) => setAt(setGuess, i, k)} />
            {Number.isInteger(my) && <div className="muted" style={{ marginTop: 6, fontSize: 13 }}>나는: {q.o[my]}</div>}
          </div>
        );
      })}
      <NextBtn ok={filled(guess, r.qs.length)} onClick={() => onDone({ guess })} last />
    </>
  );
}

const COURSE_KEY = 'ap_last_course';
function CourseIn({ nick, onDone }) {
  // 지난번에 고른 코스를 미리 선택해 둠 (바꿔도 됨)
  const [picks, setPicks] = useState(() => {
    try { const v = JSON.parse(localStorage.getItem(COURSE_KEY) || '[]'); return Array.isArray(v) && v.length === DATE_COURSE.length ? v : []; } catch { return []; }
  });
  const done = () => { try { localStorage.setItem(COURSE_KEY, JSON.stringify(picks)); } catch {} onDone({ picks }); };
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>{nick}님과 데이트한다면? 단계별로 하나씩 골라요. 둘의 코스가 얼마나 겹치는지 궁합이 나와요!</p>
      {DATE_COURSE.map((s, i) => (
        <div key={s.step} style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>{i + 1}. {s.step}</div>
          <Opts options={s.o} value={picks[i]} onPick={(k) => setAt(setPicks, i, k)} />
        </div>
      ))}
      <NextBtn ok={filled(picks, DATE_COURSE.length)} onClick={done} last />
    </>
  );
}

function CommonIn({ nick, onDone }) {
  const [left, setLeft] = useState(null); // null: 시작 전
  const [items, setItems] = useState([]);
  const [txt, setTxt] = useState('');
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const add = (e) => {
    e.preventDefault();
    const v = txt.trim().slice(0, 20);
    if (!v || items.length >= COMMON_MAX || left <= 0) return;
    setItems((p) => [...p, v]); setTxt('');
  };
  if (left === null) return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>{nick}님과 <b>{COMMON_SECONDS}초 동안</b> 대화하면서 둘의 공통점을 찾아 적어요. 예: "둘 다 막내", "둘 다 고양이파". {COMMON_GOAL}개 이상 찾으면 성공!</p>
      <button className="btn gold" onClick={() => setLeft(COMMON_SECONDS)}>타이머 시작</button>
    </>
  );
  return (
    <>
      <div className="big center" style={{ color: left <= 10 ? 'var(--err)' : 'var(--ink)', margin: '4px 0 10px' }}>{left > 0 ? `${left}초` : '시간 종료!'}</div>
      <form onSubmit={add} style={{ display: 'flex', gap: 8 }}>
        <input value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={20} placeholder="찾은 공통점" disabled={left <= 0 || items.length >= COMMON_MAX} aria-label="찾은 공통점" />
        <button className="btn" style={{ width: 80 }} disabled={left <= 0 || !txt.trim() || items.length >= COMMON_MAX}>추가</button>
      </form>
      <div style={{ marginTop: 10 }}>{items.map((t, i) => <span key={i} className="tag hl">{t}</span>)}</div>
      <p className="muted" style={{ margin: '4px 0 0' }}>{items.length}개 찾음 · 최대 {COMMON_MAX}개</p>
      <NextBtn ok={left <= 0 || items.length >= COMMON_MAX} onClick={() => onDone({ items })} last />
    </>
  );
}

function QuizIn({ r, region, onDone }) {
  const [v, setV] = useState([]);
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>상대 지역({region}) 문제예요. 끝나고 "진짜야?" 물어보세요!</p>
      {r.mine.map((q, i) => (
        <div key={i} style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>{q.q}</div>
          <Opts options={q.options} value={v[i]} onPick={(k) => setAt(setV, i, k)} cols={1} />
        </div>
      ))}
      <NextBtn ok={filled(v, r.mine.length)} onClick={() => onDone({ quiz: v })} last />
    </>
  );
}

function LieIn({ r, nick, onDone }) {
  const [p, setP] = useState(null);
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>{nick}님에 대한 문장 3개 중 <b>하나는 거짓말</b>이에요. 대화로 캐물어 보고 골라주세요!</p>
      <Opts options={r.mine.items} value={p} onPick={setP} cols={1} />
      <NextBtn ok={p !== null} onClick={() => onDone({ pick: p })} last />
    </>
  );
}

function ReactionIn({ onDone }) {
  const [phase, setPhase] = useState('idle'); // idle | wait | go | early
  const [times, setTimes] = useState([]);
  const t0 = useRef(0), timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    setPhase('wait');
    timer.current = setTimeout(() => { t0.current = performance.now(); setPhase('go'); }, 1200 + Math.random() * 2500);
  };
  const press = () => {
    if (phase === 'idle' || phase === 'early') return start();
    if (phase === 'wait') { clearTimeout(timer.current); setPhase('early'); return; }
    if (phase === 'go') {
      const ms = Math.max(80, Math.round(performance.now() - t0.current));
      setTimes((p) => [...p, Math.min(ms, 5000)]);
      setPhase('idle');
    }
  };
  const doneAll = times.length >= 3;
  const bg = { wait: '#b3261e', go: '#2e7d4f', early: '#6b6a64', idle: 'var(--green)' }[phase];
  const msg = {
    idle: doneAll ? `최고 기록 ${Math.min(...times)}ms` : times.length ? `${times.length}회: ${times[times.length - 1]}ms · 다시 시작` : '눌러서 시작 (3번 도전, 최고 기록으로 대결)',
    wait: '초록색이 되면 터치!', go: '지금!', early: '너무 빨라요! 눌러서 다시',
  }[phase];
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>둘 다 각자 도전해서 최고 기록으로 승부해요.</p>
      <button type="button" disabled={doneAll && phase === 'idle'}
        onPointerDown={press}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } }}
        style={{ width: '100%', height: 200, borderRadius: 16, border: 0, background: bg, color: '#fff', fontSize: 22, fontWeight: 800, cursor: 'pointer', touchAction: 'manipulation' }}>
        {msg}
      </button>
      {times.length > 0 && <p className="muted center">{times.map((t) => `${t}ms`).join(' · ')}</p>}
      <NextBtn ok={doneAll} onClick={() => onDone({ ms: Math.min(...times) })} last />
    </>
  );
}

// ---------- 결과 ----------
const Hit = ({ ok }) => <b style={{ color: ok ? 'var(--ok)' : 'var(--err)' }}>{ok ? '정답' : '땡'}</b>;

function Result({ r, mine, theirs, d }) {
  const nick = d.other.nickname;
  if (r.type === 'impression') {
    const real = d.meMbti && d.meMbti !== '모름' ? d.meMbti : null;
    const oReal = d.other.mbti && d.other.mbti !== '모름' ? d.other.mbti : null;
    return (
      <>
        <div className="muted">{nick}님이 본 나의 첫인상</div>
        <div style={{ margin: '6px 0 12px' }}>{theirs.kw.map((k) => <span key={k} className="tag hl" style={{ fontSize: 16 }}>{IMPRESSIONS[k]}</span>)}</div>
        <div className="muted">내가 본 {nick}님</div>
        <div style={{ margin: '6px 0 12px' }}>{mine.kw.map((k) => <span key={k} className="tag">{IMPRESSIONS[k]}</span>)}</div>
        <p style={{ margin: 0 }}>{nick}님은 나를 <b>{theirs.mbti}</b>로 예측 {real ? <>→ 실제 {real} <Hit ok={theirs.mbti === real} /></> : ''}</p>
        <p style={{ margin: '4px 0 0' }}>나는 {nick}님을 <b>{mine.mbti}</b>로 예측 {oReal ? <>→ 실제 {oReal} <Hit ok={mine.mbti === oReal} /></> : '(상대 MBTI 비공개)'}</p>
      </>
    );
  }
  if (r.type === 'telepathy') {
    const myHits = r.qs.filter((_, i) => mine.guess[i] === theirs.mine[i]).length;
    const theirHits = r.qs.filter((_, i) => theirs.guess[i] === mine.mine[i]).length;
    return (
      <>
        <div className="big center" style={{ margin: '4px 0 12px', fontSize: 30 }}>내가 맞힌 {myHits}/{r.qs.length} · 상대가 맞힌 {theirHits}/{r.qs.length}</div>
        {r.qs.map((q, i) => (
          <div key={i} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
            <b>{q.q}</b>
            <div>나: {q.o[mine.mine[i]]} · {nick}: {q.o[theirs.mine[i]]} {mine.mine[i] === theirs.mine[i] ? '🤝 같아요!' : ''}</div>
            <div className="muted">내 예측 {q.o[mine.guess[i]]} <Hit ok={mine.guess[i] === theirs.mine[i]} /></div>
          </div>
        ))}
      </>
    );
  }
  if (r.type === 'quiz') {
    const my = r.mine.filter((q, i) => q.answer === mine.quiz[i]).length;
    const th = r.theirs.filter((q, i) => q.answer === theirs.quiz[i]).length;
    return (
      <>
        <p style={{ marginTop: 0 }}>나는 {nick}님 지역 문제 <b>{my}/{r.mine.length}</b>, {nick}님은 내 지역 문제 <b>{th}/{r.theirs.length}</b></p>
        {r.mine.map((q, i) => (
          <div key={i} className="muted">{q.q} 정답: <b>{q.options[q.answer]}</b> <Hit ok={q.answer === mine.quiz[i]} /></div>
        ))}
      </>
    );
  }
  if (r.type === 'reaction') {
    const win = mine.ms < theirs.ms, tie = mine.ms === theirs.ms;
    return (
      <>
        <div className="vs center">
          <div><div className="muted">나</div><div className="big" style={{ fontSize: 30 }}>{mine.ms}ms</div></div>
          <div><div className="muted">{nick}</div><div className="big" style={{ fontSize: 30 }}>{theirs.ms}ms</div></div>
        </div>
        <p className="center" style={{ fontWeight: 800, marginBottom: 0 }}>{tie ? '무승부!' : win ? '🏆 내가 이겼어요!' : `${nick}님 승리! 다음엔 이겨보세요`}</p>
      </>
    );
  }
  if (r.type === 'aboutme' || r.type === 'debate') {
    const myHits = r.qs.filter((_, i) => mine.guess[i] === theirs.mine[i]).length;
    const same = r.qs.filter((_, i) => mine.mine[i] === theirs.mine[i]).length;
    return (
      <>
        <div className="big center" style={{ margin: '4px 0 6px', fontSize: 30 }}>내가 맞힌 {myHits}/{r.qs.length}</div>
        <p className="center muted" style={{ marginTop: 0 }}>{same ? `둘이 같은 답 ${same}개!` : '하나도 안 겹쳤어요. 그래서 더 궁금해요'}</p>
        {r.qs.map((q, i) => (
          <div key={i} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
            <b>{q.q}</b>
            <div>나: {q.o[mine.mine[i]]} · {nick}: {q.o[theirs.mine[i]]} {mine.mine[i] === theirs.mine[i] ? '🤝 같아요!' : ''}</div>
            <div className="muted">내 예측 {q.o[mine.guess[i]]} <Hit ok={mine.guess[i] === theirs.mine[i]} /></div>
          </div>
        ))}
      </>
    );
  }
  if (r.type === 'datecourse') {
    const same = DATE_COURSE.filter((_, i) => mine.picks[i] === theirs.picks[i]).length;
    const pct = Math.round((same / DATE_COURSE.length) * 100);
    const msg = pct === 100 ? '완벽한 코스 궁합! 바로 날 잡으세요' : pct >= 75 ? '거의 같은 코스! 잘 맞을 것 같아요' : pct >= 50 ? '반반 섞으면 딱 좋은 데이트' : pct > 0 ? '서로의 코스를 체험해보는 재미!' : '정반대! 그래서 더 궁금해요';
    return (
      <>
        <div className="big center" style={{ fontSize: 40 }}>궁합 {pct}%</div>
        <p className="center" style={{ fontWeight: 700, marginTop: 6 }}>{msg}</p>
        {DATE_COURSE.map((s, i) => (
          <div key={s.step} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
            <b>{s.step}</b> {mine.picks[i] === theirs.picks[i] ? <span className="tag hl">{s.o[mine.picks[i]]} 🤝</span> : <span className="muted">나 {s.o[mine.picks[i]]} · {nick} {s.o[theirs.picks[i]]}</span>}
          </div>
        ))}
      </>
    );
  }
  if (r.type === 'common') {
    const ok = mine.items.length >= COMMON_GOAL && theirs.items.length >= COMMON_GOAL;
    return (
      <>
        <p className="center" style={{ fontWeight: 800, marginTop: 0 }}>{ok ? `🎉 둘 다 ${COMMON_GOAL}개 이상! 생각보다 닮았네요` : '다음엔 더 많이 찾아봐요!'}</p>
        <div className="vs">
          <div><div className="muted">내가 찾은 {mine.items.length}개</div>{mine.items.map((t, i) => <span key={i} className="tag">{t}</span>)}</div>
          <div><div className="muted">{nick}님이 찾은 {theirs.items.length}개</div>{theirs.items.map((t, i) => <span key={i} className="tag">{t}</span>)}</div>
        </div>
      </>
    );
  }
  if (r.type === 'lie') {
    return (
      <>
        <p style={{ marginTop: 0 }}>{nick}님의 거짓말은 “<b>{r.mine.items[r.mine.lie]}</b>” <Hit ok={mine.pick === r.mine.lie} /></p>
        <p style={{ marginBottom: 0 }}>{nick}님은 내 거짓말을 “{r.theirs.items[theirs.pick]}”로 골랐어요 <Hit ok={theirs.pick === r.theirs.lie} /></p>
      </>
    );
  }
  return null;
}

// ---------- 숨은 취향 탐정 ----------
function Detective({ d, detect }) {
  const s = d.detect;
  const [val, setVal] = useState({ food: '', weekend: '' });
  const [msg, setMsg] = useState('');
  const left = DETECT_TRIES - s.tries;
  async function guess(field) {
    const res = await detect(field, val[field]);
    if (res?.lastHit === true) setMsg('🎉 정답! +1점');
    else if (res?.lastHit === false) setMsg('땡! 대화로 더 캐물어 보세요');
  }
  return (
    <div className="card">
      <h2>🕵️ 숨은 취향 탐정 <span className="hint">보너스</span></h2>
      <p className="muted" style={{ marginTop: 0 }}>{d.other.nickname}님의 비공개 답을 대화로 알아내서 맞혀보세요. 기회 {DETECT_TRIES}번, 하나 맞힐 때마다 나만 +1점!</p>
      {Object.entries(DETECT).map(([f, def]) => (
        <div key={f} style={{ marginBottom: 12 }}>
          <label style={{ marginTop: 0 }}>{def.label}</label>
          {s[f] ? <div className="okmsg" style={{ marginTop: 0 }}>✓ 맞혔어요!</div> : (
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={val[f]} onChange={(e) => setVal((p) => ({ ...p, [f]: e.target.value }))} disabled={left <= 0} aria-label={def.label}>
                <option value="">선택</option>{def.options.map((x) => <option key={x}>{x}</option>)}
              </select>
              <button className="btn" style={{ width: 96 }} disabled={!val[f] || left <= 0} onClick={() => guess(f)}>맞히기</button>
            </div>
          )}
        </div>
      ))}
      <p className="muted" style={{ margin: 0 }}>남은 기회 {left}번 {msg && `· ${msg}`}</p>
    </div>
  );
}
