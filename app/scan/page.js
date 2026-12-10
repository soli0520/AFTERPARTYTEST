'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Top, Nav, api } from '../ui';

// QR 내용에서 내부 코드 추출: https://도메인/p/ABCD
function extract(text) {
  const m = String(text).match(/\/p\/([A-Z0-9]{4})/i);
  return m ? m[1].toUpperCase() : null;
}

export default function Scan() {
  const r = useRouter();
  const qrRef = useRef(null);
  const [err, setErr] = useState('');
  const [nick, setNick] = useState('');
  const [camOn, setCamOn] = useState(false);

  const go = (c) => r.push(`/p/${c}`);

  async function findByNick(e) {
    e.preventDefault();
    setErr('');
    const { status, data } = await api(`/api/find?nickname=${encodeURIComponent(nick.trim())}`);
    if (status === 200) go(data.code); else setErr(data.error || '찾지 못했어요');
  }

  async function startCam() {
    setErr('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const q = new Html5Qrcode('reader');
      qrRef.current = q;
      await q.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        (text) => {
          const c = extract(text);
          if (c) { q.stop().catch(() => {}); go(c); }
        },
        () => {},
      );
      setCamOn(true);
    } catch (e) {
      setErr('카메라를 켤 수 없어요. 아래 "사진으로 찍기"나 닉네임 입력을 써주세요.');
    }
  }

  useEffect(() => () => { qrRef.current?.isScanning && qrRef.current.stop().catch(() => {}); }, []);

  async function fromFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      if (qrRef.current?.isScanning) await qrRef.current.stop();
      const q = new Html5Qrcode('reader-file');
      const text = await q.scanFile(file, false);
      const c = extract(text);
      if (c) go(c); else setErr('이 사진에서 이름표 QR을 못 찾았어요');
    } catch { setErr('QR을 읽지 못했어요. 더 가까이서 다시 찍어주세요'); }
    e.target.value = '';
  }

  return (
    <>
      <Top title="QR 찍기" sub="서로의 이름표를 찍으면 미니게임이 열려요" />
      <div className="wrap">
        <div className="card">
          <div id="reader" />
          <div id="reader-file" style={{ display: 'none' }} />
          {!camOn && <div style={{ marginTop: 12 }}><button className="btn" onClick={startCam}>카메라 켜기</button></div>}
          <div style={{ marginTop: 10 }}>
            <label className="btn ghost" style={{ margin: 0 }}>
              사진으로 찍기
              <input type="file" accept="image/*" capture="environment" onChange={fromFile} style={{ display: 'none' }} />
            </label>
          </div>
          {err && <p className="err">{err}</p>}
        </div>
        <form className="card" onSubmit={findByNick}>
          <h2>닉네임으로 찾기</h2>
          <p className="muted">QR이 안 찍히면 상대 이름표에 적힌 닉네임을 입력하세요.</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={12} placeholder="상대 닉네임" aria-label="상대 닉네임" />
            <button className="btn" style={{ width: 96 }}>열기</button>
          </div>
        </form>
      </div>
      <Nav />
    </>
  );
}
