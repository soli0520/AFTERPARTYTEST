'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Top, api } from '../ui';
import { SITE_URL } from '@/lib/data';

const KEY = 'ap_admin_key';
const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };

function adminApi(path, opts = {}) {
  return api(path, { ...opts, headers: { 'x-admin-key': getKey() } });
}

export default function Admin() {
  const [key, setKey] = useState('');
  const [authed, setAuthed] = useState(false);
  const [guests, setGuests] = useState([]);
  const [win, setWin] = useState(null);
  const [lines, setLines] = useState('');
  const [msg, setMsg] = useState({});
  const [copied, setCopied] = useState('');

  async function load() {
    const { status, data } = await adminApi('/api/admin');
    if (status === 401) { setAuthed(false); return; }
    setAuthed(true); setGuests(data.guests); setWin(data.windows);
  }
  useEffect(() => { setKey(getKey()); load(); }, []);

  function login(e) {
    e.preventDefault();
    try { localStorage.setItem(KEY, key); } catch {}
    load();
  }

  async function create() {
    setMsg({});
    const { status, data } = await adminApi('/api/admin', { method: 'POST', body: JSON.stringify({ action: 'create', lines }) });
    if (status === 200) { setMsg({ ok: `${data.created}명 등록 완료` }); setLines(''); load(); } else setMsg({ err: data.error || '등록 실패' });
  }

  async function setMode(key, value) {
    setMsg({});
    const { status, data } = await adminApi('/api/admin', { method: 'POST', body: JSON.stringify({ action: 'setting', key, value }) });
    if (status !== 200) setMsg({ err: data.error || '설정 실패' });
    load();
  }

  async function del(g) {
    if (!window.confirm(`${g.name}님을 삭제할까요? 게임 기록도 함께 지워져요.`)) return;
    await adminApi('/api/admin', { method: 'POST', body: JSON.stringify({ action: 'delete_guest', id: g.id }) });
    load();
  }

  async function wipe() {
    const c = window.prompt('모든 하객·게임·호감 데이터를 지웁니다. 계속하려면 "전체삭제"를 입력하세요.');
    if (c !== '전체삭제') return;
    await adminApi('/api/admin', { method: 'POST', body: JSON.stringify({ action: 'wipe', confirm: c }) });
    load();
  }

  const invite = (g) =>
    `💍 애프터파티 초대장\n${g.name}님, 와주셔서 고마워요!\n아래 링크로 들어가서 파티 전에 프로필을 만들어 주세요 (사진 없음, 1분이면 끝)\n👉 ${SITE_URL}/i/${g.token}\n\n※ 처음 저장할 때 PIN 4자리를 정해요. 로그인이 풀리면 닉네임 + PIN으로 들어오면 돼요.`;

  async function copy(text, id) {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(''), 1500); }
    catch { window.prompt('복사해서 쓰세요', text); }
  }

  if (!authed) return (
    <>
      <Top title="관리자" />
      <form className="wrap" onSubmit={login}>
        <div className="card">
          <label htmlFor="k">ADMIN_KEY</label>
          <input id="k" type="password" value={key} onChange={(e) => setKey(e.target.value)} />
          <div style={{ marginTop: 12 }}><button className="btn">입장</button></div>
        </div>
      </form>
    </>
  );

  const done = guests.filter((g) => g.profile_done).length;
  return (
    <>
      <Top title="관리자" sub={`하객 ${guests.length}명 · 프로필 완료 ${done}명 · 호감 참여 ${guests.filter((g) => g.like_opt_in).length}명`} />
      <div className="wrap" style={{ maxWidth: 900 }}>
        <div className="card">
          <h2>하객 등록</h2>
          <p className="muted">한 줄에 한 명: <code>이름,테이블번호</code> (테이블은 생략 가능)</p>
          <textarea rows={6} value={lines} onChange={(e) => setLines(e.target.value)} placeholder={'김철수,1\n이영희,2'} />
          <div style={{ marginTop: 10 }}><button className="btn" onClick={create}>등록</button></div>
          {msg.ok && <p className="okmsg">{msg.ok}</p>}
          {msg.err && <p className="err">{msg.err}</p>}
        </div>

        {win && (
          <div className="card">
            <h2>호감 토큰 · 결과 공개</h2>
            {[['like_mode', '호감 토큰', win.likeOpen, win.likeAt], ['result_mode', '결과 공개', win.resultOpen, win.resultAt]].map(([k, label, on, at]) => (
              <div key={k} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <b>{label}</b>
                  <span className={on ? 'okmsg' : 'muted'} style={{ margin: 0 }}>{on ? '지금 열림' : '지금 닫힘'}</span>
                </div>
                <div className="chips" style={{ marginTop: 6 }}>
                  {[['auto', `시간대로${at ? ` (${new Date(at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })})` : ''}`], ['open', '지금 열기'], ['closed', '닫기']].map(([v, t]) => (
                    <button key={v} className={`chip ${win[k] === v ? 'on' : ''}`} onClick={() => setMode(k, v)}>{t}</button>
                  ))}
                </div>
              </div>
            ))}
            <p className="muted" style={{ margin: 0 }}>결과가 열리면 호감 토큰은 자동으로 마감돼요. 테스트가 끝나면 둘 다 <b>시간대로</b>로 돌려두세요.</p>
          </div>
        )}

        <div className="row" style={{ marginBottom: 6 }}>
          <Link className="btn ghost" href="/admin/tags">이름표 인쇄</Link>
          <Link className="btn ghost" href="/rank?tv=1">TV 랭킹 화면</Link>
        </div>
        <Link className="btn gold" href="/admin/test" style={{ marginBottom: 6 }}>게임 테스트 (QR 없이 바로 해보기)</Link>

        <div className="card" style={{ overflowX: 'auto' }}>
          <h2>하객 목록</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr style={{ textAlign: 'left', color: 'var(--sub)' }}>
              <th>이름</th><th>테이블</th><th>PIN</th><th>닉네임</th><th>점수</th><th></th>
            </tr></thead>
            <tbody>
              {guests.map((g) => (
                <tr key={g.id} style={{ borderTop: '1px solid var(--line)' }}>
                  <td style={{ padding: '10px 4px' }}>{g.name}</td>
                  <td>{g.table_no || '-'}</td>
                  <td>{g.pin || <span className="muted">미설정</span>}</td>
                  <td>{g.profile_done ? g.nickname : <span className="err" style={{ margin: 0 }}>미완료</span>}</td>
                  <td>{g.score} <span className="muted">({g.count}명)</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="chip" onClick={() => copy(invite(g), g.id)}>{copied === g.id ? '복사됨' : '초대문 복사'}</button>{' '}
                    <button className="chip" onClick={() => del(g)}>삭제</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button className="btn ghost" style={{ borderColor: 'var(--err)', color: 'var(--err)' }} onClick={wipe}>행사 후 전체 데이터 삭제</button>
      </div>
    </>
  );
}
