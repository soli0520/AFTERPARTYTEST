'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { api } from '../../ui';
import { SITE_URL } from '@/lib/data';

// A4 한 장에 8개 (2열 x 4행). 브라우저 인쇄 → 잘라서 명찰 케이스에 넣기
export default function Tags() {
  const [tags, setTags] = useState(null);

  useEffect(() => { (async () => {
    let key = '';
    try { key = localStorage.getItem('ap_admin_key') || ''; } catch {}
    const { status, data } = await api('/api/admin', { headers: { 'x-admin-key': key } });
    if (status !== 200) return setTags([]);
    const out = await Promise.all(data.guests.map(async (g) => ({
      ...g, qr: await QRCode.toDataURL(`${SITE_URL}/p/${g.code}`, { width: 400, margin: 1 }),
    })));
    setTags(out);
  })(); }, []);

  if (!tags) return <p style={{ padding: 20 }}>만드는 중…</p>;
  if (!tags.length) return <p style={{ padding: 20 }}>하객이 없거나 관리자 로그인이 필요해요. /admin 에서 먼저 로그인하세요.</p>;

  return (
    <>
      <style>{`
        @page { size: A4; margin: 10mm; }
        body { background: #fff; }
        .sheet { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; padding: 6mm; }
        .tagc { border: 1px dashed #bbb; border-radius: 4mm; height: 64mm; display: flex; align-items: center; gap: 5mm; padding: 5mm; break-inside: avoid; }
        .tagc img { width: 46mm; height: 46mm; }
        .tagc .nm { font-size: 22pt; font-weight: 800; line-height: 1.1; }
        .tagc .cd { font-size: 13pt; letter-spacing: .15em; margin-top: 3mm; }
        .tagc .tb { font-size: 11pt; color: #666; margin-top: 2mm; }
        .tagc .hint { font-size: 9pt; color: #888; margin-top: 4mm; }
        .noprint { padding: 12px; }
        @media print { .noprint { display: none; } }
      `}</style>
      <div className="noprint"><button className="btn" style={{ maxWidth: 240 }} onClick={() => window.print()}>인쇄하기</button></div>
      <div className="sheet">
        {tags.map((g) => (
          <div className="tagc" key={g.id}>
            <img src={g.qr} alt="" />
            <div>
              <div className="nm">{g.nickname || g.name}</div>
              <div className="cd">CODE {g.code}</div>
              {g.table_no && <div className="tb">{g.table_no}번 테이블</div>}
              <div className="hint">서로 찍으면 미니게임 시작!</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
