'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Top, Nav, api, LoginNeeded } from '../ui';
import { REGIONS, AGE_BANDS, RELATIONS, TAGS, MBTIS, HIDDEN_FOOD, HIDDEN_WEEKEND, MILESTONES, SITE_URL, ALL_TELEPATHY, ABOUT_ME } from '@/lib/data';

const EMPTY = { nickname: '', gender: '', age_band: '', region: '', relation: '', tags: [], mbti: '모름', intro: '', hidden_food: '', hidden_weekend: '', like_opt_in: false, interest: '', contact: '', tl_items: ['', '', ''], tl_lie: null, tp_answers: {} };

export default function Me() {
  const [state, setState] = useState('loading');
  const [f, setF] = useState(EMPTY);
  const [me, setMe] = useState(null);
  const [stats, setStats] = useState(null);
  const [qr, setQr] = useState('');
  const [msg, setMsg] = useState({});
  const [editing, setEditing] = useState(true);
  const [pinOpen, setPinOpen] = useState(false);
  const [pin, setPin] = useState({ a: '', b: '' });
  const [pinErr, setPinErr] = useState('');
  const [waiting, setWaiting] = useState([]);

  async function load() {
    const { status, data } = await api('/api/me');
    if (status === 401) return setState('login');
    setMe(data.me); setStats(data.stats);
    const m = data.me;
    setF({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, m[k] ?? EMPTY[k]])), tl_items: m.tl_items?.length === 3 ? m.tl_items : ['', '', ''], tp_answers: m.tp_answers || {} });
    setEditing(!m.profile_done);
    if (m.profile_done) api('/api/pending').then(({ status, data }) => { if (status === 200) setWaiting(data.waiting || []); });
    setState('ok');
    QRCode.toDataURL(`${SITE_URL}/p/${m.code}`, { width: 360, margin: 1 }).then(setQr).catch(() => {});
  }
  useEffect(() => { load(); }, []);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const toggleTag = (t) => set('tags', f.tags.includes(t) ? f.tags.filter((x) => x !== t) : f.tags.length >= 6 ? f.tags : [...f.tags, t]);

  async function save(e) {
    e?.preventDefault();
    setMsg({});
    // 처음 저장이면 PIN부터 정하기
    if (!me.hasPin && !pinOpen) { setPinErr(''); setPinOpen(true); return; }
    if (!me.hasPin) {
      if (!/^\d{4}$/.test(pin.a)) return setPinErr('숫자 4자리로 정해주세요');
      if (pin.a !== pin.b) return setPinErr('두 번 입력한 PIN이 달라요');
    }
    const { status, data } = await api('/api/me', { method: 'PUT', body: JSON.stringify({ ...f, pin: me.hasPin ? undefined : pin.a }) });
    if (status !== 200) { if (data.pin_required) return setPinErr(data.error); setPinOpen(false); return setMsg({ err: data.error || '저장 실패' }); }
    setPinOpen(false);
    if (!data.profile_done) return setMsg({ err: `아직 빠진 항목: ${data.missing.join(', ')}` });
    setMsg({ ok: '저장했어요! 이제 QR을 찍으러 가볼까요?' });
    load();
  }

  if (state === 'loading') return <div className="wrap muted">불러오는 중…</div>;
  if (state === 'login') return (<><Top title="After Party" /><div className="wrap"><LoginNeeded /></div></>);

  const next = MILESTONES.find((m) => (stats?.count || 0) < m.at);

  return (
    <>
      <Top title={me.nickname ? `${me.nickname}님` : '프로필 만들기'} sub={me.profile_done ? (me.table_no ? `${me.table_no}번 테이블` : '') : '프로필을 완성하면 내 QR이 생겨요'} />
      <div className="wrap">
        {waiting.length > 0 && (
          <div className="card" style={{ borderColor: '#ecd28f', background: 'var(--hl)' }}>
            <h2>나를 기다리는 게임 {waiting.length}개</h2>
            {waiting.map((w) => (
              <Link key={w.code} href={`/p/${w.code}`} className="opt" style={{ display: 'flex', justifyContent: 'space-between', textDecoration: 'none' }}>
                <span><b>{w.nickname}</b>님{w.theyStarted ? '이 시작한 게임' : '과 하던 게임'}</span><span>이어하기 →</span>
              </Link>
            ))}
          </div>
        )}

        {me.profile_done && (
          <div className="card">
            <div className="row">
              <div><div className="muted">내 점수</div><div className="big">{stats.score}</div></div>
              <div><div className="muted">함께한 사람</div><div className="big">{stats.count}<span style={{ fontSize: 18 }}>명</span></div></div>
            </div>
            {stats.rank && <p className="muted" style={{ marginBottom: 6 }}>현재 {stats.total}명 중 {stats.rank}위</p>}
            {next ? (
              <>
                <p style={{ margin: '8px 0 6px', fontSize: 14 }}><b>{next.at - stats.count}명</b> 더 만나면 <b>{next.label}</b></p>
                <div className="bar"><i style={{ width: `${Math.min(100, (stats.count / next.at) * 100)}%` }} /></div>
              </>
            ) : <div className="banner">모든 단계 달성! 진행자에게 상품 받아가세요</div>}
            <div style={{ marginTop: 14 }}><Link className="btn" href="/scan">QR 찍으러 가기</Link></div>
          </div>
        )}

        {me.profile_done && qr && (
          <div className="card center">
            <h2>내 QR</h2>
            <img src={qr} alt="내 QR 코드" style={{ width: 200, height: 200 }} />
            <p className="muted">이름표 QR과 같아요. 상대가 찍게 보여주세요. QR이 안 되면 상대가 내 닉네임 <b>{me.nickname}</b>을 입력하면 돼요.</p>
          </div>
        )}

        {!editing ? (
          <button className="btn ghost" onClick={() => setEditing(true)}>프로필 수정</button>
        ) : (
          <form className="card" onSubmit={save}>
            <h2>내 프로필</h2>
            <p className="muted">사진은 없어요. 얼굴은 현장에서! 연락처와 숨은 질문은 다른 사람에게 보이지 않아요.</p>

            <label htmlFor="nick">닉네임 <span className="hint">다시 로그인할 때 닉네임 + PIN으로 들어와요</span></label>
            <input id="nick" value={f.nickname} onChange={(e) => set('nickname', e.target.value)} maxLength={12} placeholder="파티에서 불릴 이름" />

            <div className="row">
              <div>
                <label htmlFor="gender">성별</label>
                <select id="gender" value={f.gender} onChange={(e) => set('gender', e.target.value)}>
                  <option value="">선택</option><option value="M">남</option><option value="F">여</option>
                </select>
              </div>
              <div>
                <label htmlFor="age">연령대</label>
                <select id="age" value={f.age_band} onChange={(e) => set('age_band', e.target.value)}>
                  <option value="">선택</option>{AGE_BANDS.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>
            </div>

            <div className="row">
              <div>
                <label htmlFor="region">사는 지역</label>
                <select id="region" value={f.region} onChange={(e) => set('region', e.target.value)}>
                  <option value="">선택</option>{REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="mbti">MBTI</label>
                <select id="mbti" value={f.mbti} onChange={(e) => set('mbti', e.target.value)}>
                  {MBTIS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
            </div>

            <label htmlFor="rel">신랑신부와의 관계</label>
            <select id="rel" value={f.relation} onChange={(e) => set('relation', e.target.value)}>
              <option value="">선택</option>{RELATIONS.map((r) => <option key={r}>{r}</option>)}
            </select>

            <label>관심사 <span className="hint">최대 6개</span></label>
            <div className="chips">
              {TAGS.map((t) => (
                <button type="button" key={t} className={`chip ${f.tags.includes(t) ? 'on' : ''}`} onClick={() => toggleTag(t)}>{t}</button>
              ))}
            </div>

            <label htmlFor="intro">한마디 <span className="hint">이런 얘기 하면 좋아요</span></label>
            <input id="intro" value={f.intro} onChange={(e) => set('intro', e.target.value)} maxLength={60} placeholder="예: 요즘 러닝 크루 찾는 중!" />

            <h2 style={{ marginTop: 22 }}>숨은 질문 <span className="hint">비공개 · 게임에서 "숨은 공통점"으로만 쓰여요</span></h2>
            <div className="row">
              <div>
                <label htmlFor="hf">제일 좋아하는 음식</label>
                <select id="hf" value={f.hidden_food} onChange={(e) => set('hidden_food', e.target.value)}>
                  <option value="">선택</option>{HIDDEN_FOOD.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="hw">주말엔 주로</label>
                <select id="hw" value={f.hidden_weekend} onChange={(e) => set('hidden_weekend', e.target.value)}>
                  <option value="">선택</option>{HIDDEN_WEEKEND.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
            </div>

            <h2 style={{ marginTop: 22 }}>이심전심 미리 답하기 <span className="hint">게임에서 상대가 맞히는 내 답이에요</span></h2>
            {ALL_TELEPATHY.map((t) => (
              <div key={t.id} style={{ marginBottom: 12 }}>
                <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 15 }}>{t.q}</div>
                <div className="chips">
                  {t.o.map((opt, k) => (
                    <button type="button" key={k} className={`chip ${f.tp_answers?.[t.id] === k ? 'on' : ''}`}
                      onClick={() => set('tp_answers', { ...(f.tp_answers || {}), [t.id]: k })}>{opt}</button>
                  ))}
                </div>
              </div>
            ))}

            <h2 style={{ marginTop: 22 }}>나를 맞혀봐 미리 답하기 <span className="hint">게임에서 상대가 나를 맞혀요</span></h2>
            <label htmlFor="yt" style={{ marginTop: 0 }}>최애 유튜브 채널 <span className="hint">선택 · 프로필에 공개돼요</span></label>
            <input id="yt" value={f.tp_answers?.yt || ''} maxLength={30} placeholder="예: 침착맨, 피식대학"
              onChange={(e) => set('tp_answers', { ...(f.tp_answers || {}), yt: e.target.value })} />
            <div style={{ height: 12 }} />
            {ABOUT_ME.map((t) => (
              <div key={t.id} style={{ marginBottom: 12 }}>
                <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 15 }}>{t.q}</div>
                <div className="chips">
                  {t.o.map((opt, k) => (
                    <button type="button" key={k} className={`chip ${f.tp_answers?.[t.id] === k ? 'on' : ''}`}
                      onClick={() => set('tp_answers', { ...(f.tp_answers || {}), [t.id]: k })}>{opt}</button>
                  ))}
                </div>
              </div>
            ))}

            <h2 style={{ marginTop: 22 }}>거짓말 탐지기 <span className="hint">선택 · 둘 다 쓰면 게임에 등장</span></h2>
            <p className="muted" style={{ marginTop: 0 }}>나에 대한 문장 3개 중 하나만 거짓말로 쓰고, 어느 게 거짓인지 체크하세요. 예: "스카이다이빙 해봤다"</p>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <input value={f.tl_items[i]} maxLength={40} placeholder={`문장 ${i + 1}`} aria-label={`거짓말 탐지기 문장 ${i + 1}`}
                  onChange={(e) => set('tl_items', f.tl_items.map((t, k) => (k === i ? e.target.value : t)))} />
                <button type="button" className={`chip ${f.tl_lie === i ? 'on' : ''}`} style={{ whiteSpace: 'nowrap' }} onClick={() => set('tl_lie', i)}>거짓</button>
              </div>
            ))}

            <h2 style={{ marginTop: 22 }}>호감 토큰 <span className="hint">선택 참여</span></h2>
            <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 500 }}>
              <input type="checkbox" checked={f.like_opt_in} onChange={(e) => set('like_opt_in', e.target.checked)} style={{ width: 22, height: 22 }} />
              솔로예요. 파티 끝에 호감 토큰 나누기에 참여할게요
            </label>
            {f.like_opt_in && (
              <>
                <label htmlFor="int">관심 있는 상대</label>
                <select id="int" value={f.interest} onChange={(e) => set('interest', e.target.value)}>
                  <option value="">선택</option><option value="F">여성</option><option value="M">남성</option><option value="ALL">모두</option>
                </select>
                <label htmlFor="ct">연락처 <span className="hint">서로 토큰을 주고받았을 때만 다음 날 공개</span></label>
                <input id="ct" value={f.contact} onChange={(e) => set('contact', e.target.value)} maxLength={40} placeholder="카톡 ID 또는 전화번호" />
              </>
            )}

            {msg.err && <p className="err">{msg.err}</p>}
            {msg.ok && <p className="okmsg">{msg.ok}</p>}
            <div style={{ marginTop: 18 }}><button className="btn">저장</button></div>
          </form>
        )}

        {pinOpen && (
          <div role="dialog" aria-modal="true" aria-labelledby="pinTitle"
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', padding: 16, zIndex: 20 }}>
            <form className="card" style={{ width: '100%', maxWidth: 400, margin: 0 }} onSubmit={save}>
              <h2 id="pinTitle">내 PIN 정하기</h2>
              <p className="muted" style={{ marginTop: 0 }}>로그인이 풀리면 <b>닉네임 + PIN</b>으로 다시 들어와요. 잊지 않을 숫자 4자리로 정해주세요.</p>
              <label htmlFor="p1">PIN (숫자 4자리)</label>
              <input id="p1" type="password" inputMode="numeric" maxLength={4} autoFocus autoComplete="new-password"
                value={pin.a} onChange={(e) => setPin((p) => ({ ...p, a: e.target.value.replace(/\D/g, '') }))} />
              <label htmlFor="p2">한 번 더</label>
              <input id="p2" type="password" inputMode="numeric" maxLength={4} autoComplete="new-password"
                value={pin.b} onChange={(e) => setPin((p) => ({ ...p, b: e.target.value.replace(/\D/g, '') }))} />
              {pinErr && <p className="err">{pinErr}</p>}
              <div className="row" style={{ marginTop: 16 }}>
                <button type="button" className="btn ghost" onClick={() => setPinOpen(false)}>취소</button>
                <button className="btn">PIN 정하고 저장</button>
              </div>
            </form>
          </div>
        )}
      </div>
      <Nav />
    </>
  );
}
