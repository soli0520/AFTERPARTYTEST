'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Top } from '../../ui';
import { REL, Encounter } from '../../games';
import { REGIONS } from '@/lib/data';
import { buildGame, commons, hiddenCount, points, relation } from '@/lib/game';

// 게임 테스트: QR을 찍었다고 치고, 가상의 상대가 1.5초 뒤 자동으로 답함. DB·점수에 영향 없음.
const ME = {
  id: 'a-me', nickname: '나', gender: 'M', age_band: '30대 초반', region: 'seoul', relation: '신랑 회사',
  tags: ['여행', '러닝', '맛집'], mbti: 'ENFP', intro: '', table_no: 1, hidden_food: '고기', hidden_weekend: '운동',
};
const PRESETS = [
  { key: 'local', label: '동네 토크', hint: '같은 지역', other: { region: 'seoul', tags: ['여행', '카페'], age_band: '30대 초반', table_no: 1 } },
  { key: 'balance', label: '밸런스 게임', hint: '가까운 지역', other: { region: 'gg_south', tags: ['러닝', '게임'], age_band: '20대 후반', table_no: 2 } },
  { key: 'quiz', label: '지역 퀴즈', hint: '먼 지역', other: { region: 'gyeongnam', tags: ['맛집'], age_band: '30대 중반', table_no: 3 } },
  { key: 'zero', label: '공통점 0개', hint: '보너스 +2 확인', other: { region: 'abroad', tags: ['골프'], age_band: '40대 이상', relation: '가족·친척', mbti: 'ISTJ', table_no: 4 } },
];
const BOT_PICKS = ['성내동 쭈꾸미 골목', '해운대 시장 떡볶이', '동네 단골 이자카야', '한강 산책로'];
const rnd = (n) => Math.floor(Math.random() * n);

export default function GameTest() {
  const [myRegion, setMyRegion] = useState(ME.region);
  const [other, setOther] = useState(null);
  const [seed, setSeed] = useState(0);
  const [st, setSt] = useState({ my: null, their: null });

  const me = { ...ME, region: myRegion };
  const opp = other && {
    id: `b-other-${seed}`, nickname: '테스트상대', gender: 'F', relation: '신부 학교', mbti: 'INFJ',
    intro: '요즘 러닝 크루 찾는 중!', hidden_food: '고기', hidden_weekend: '집콕', ...other,
  };
  const game = useMemo(() => (opp ? buildGame(me, opp) : null), [opp?.id, opp?.region, myRegion, JSON.stringify(other)]);

  function start(o) { setOther(o); setSeed((s) => s + 1); setSt({ my: null, their: null }); }

  function botAnswer() {
    if (game.type === 'local') return { pick: BOT_PICKS[rnd(BOT_PICKS.length)], balance: game.payload.balance.map(() => rnd(2)) };
    if (game.type === 'balance') return { balance: game.payload.balance.map(() => rnd(2)) };
    return { quiz: game.payload[opp.id].map(() => rnd(4)) };
  }

  function submit(ans) {
    setSt({ my: ans, their: null });
    setTimeout(() => setSt({ my: ans, their: botAnswer() }), 1500);
  }

  let d = null;
  if (opp && game) {
    const done = !!(st.my && st.their);
    let payload = game.payload;
    if (game.type === 'quiz') {
      payload = {
        mine: game.payload[me.id].map((q) => (st.my ? q : { q: q.q, options: q.options })),
        theirs: done ? game.payload[opp.id] : null,
      };
    }
    d = {
      test: true, other: opp, commons: commons(me, opp), hidden: hiddenCount(me, opp), relation: relation(me, opp),
      game: { type: game.type, payload }, myAnswer: st.my, theirAnswered: !!st.their,
      theirAnswer: done ? st.their : null, done, points: done ? points(me, opp) : null,
    };
  }

  return (
    <>
      <Top title="게임 테스트" sub="QR을 찍었다고 치고 바로 게임해보기 · 점수/DB에 기록 안 됨" />
      <div className="wrap">
        <div className="card">
          <h2>게임 고르기</h2>
          <div className="row">
            {PRESETS.map((p) => (
              <button key={p.key} className="btn ghost" style={{ flexDirection: 'column', gap: 0, minHeight: 64 }}
                onClick={() => { setMyRegion('seoul'); start(p.other); }}>
                {p.label}<span className="hint">{p.hint}</span>
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 4 }}>
            <div>
              <label htmlFor="mr">내 지역</label>
              <select id="mr" value={myRegion} onChange={(e) => { setMyRegion(e.target.value); setSt({ my: null, their: null }); setSeed((s) => s + 1); }}>
                {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="or">상대 지역</label>
              <select id="or" value={other?.region || ''} onChange={(e) => start({ ...(other || PRESETS[1].other), region: e.target.value })}>
                <option value="" disabled>선택</option>
                {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          </div>
          {d && <p className="muted" style={{ marginBottom: 0 }}>지역 조합 → <b>{REL[d.relation][1]}</b></p>}
          {d && <div style={{ marginTop: 10 }}><button className="btn ghost" onClick={() => start(other)}>문제 새로 섞어서 다시하기</button></div>}
        </div>

        {d ? <Encounter key={`${opp.id}-${myRegion}`} d={d} submit={submit} /> : <p className="muted center">위에서 게임을 골라주세요</p>}

        <div style={{ marginTop: 16 }}><Link className="btn ghost" href="/admin">관리자로 돌아가기</Link></div>
      </div>
    </>
  );
}
