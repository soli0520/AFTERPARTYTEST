'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Top } from '../../ui';
import { REL, Encounter } from '../../games';
import { REGIONS, IMPRESSIONS } from '@/lib/data';
import { applyDetect, buildGame, fillAnswer, makeView, points } from '@/lib/game';
import { ALL_TELEPATHY, ABOUT_ME, DATE_COURSE } from '@/lib/data';

// 게임 테스트: QR을 찍었다고 치고, 가상의 상대가 1.5초 뒤 자동으로 답함. DB·점수에 영향 없음.
const ME = {
  id: 'a-me', nickname: '나', gender: 'M', age_band: '30대 초반', region: 'seoul', relation: '신랑 회사',
  tags: ['여행', '러닝', '맛집'], mbti: 'ENFP', intro: '', table_no: 1, hidden_food: '고기', hidden_weekend: '운동',
  tp_answers: Object.fromEntries([...ALL_TELEPATHY.map((t, i) => [t.id, i % 4]), ...ABOUT_ME.map((t, i) => [t.id, i % 4])]),
  like_opt_in: true, interest: 'F',
};
const MY_LIES = { tl_items: ['스카이다이빙 해봤다', '고양이 두 마리 키운다', '마라톤 풀코스 완주했다'], tl_lie: 1 };
const OPP_LIES = { tl_items: ['제주도에서 1년 살았다', '번지점프 무서워서 못 한다', '요리 자격증 있다'], tl_lie: 2 };
const PRESETS = [
  { label: '데이트 코스 궁합', hint: '솔로 남녀', force: 'datecourse', other: { region: 'gg_south', tags: ['여행'], age_band: '30대 초반', table_no: 2, like_opt_in: true, interest: 'M' } },
  { label: '나를 맞혀봐', hint: '남녀 쌍', force: 'aboutme', other: { region: 'gg_south', tags: ['러닝'], age_band: '20대 후반', table_no: 2 } },
  { label: '60초 공통점 찾기', hint: '랜덤 등장', force: 'common', other: { region: 'gg_south', tags: ['러닝', '게임'], age_band: '20대 후반', table_no: 2 } },
  { label: '이심전심 · 동네편', hint: '같은 지역', force: 'telepathy', other: { region: 'seoul', tags: ['여행', '카페'], age_band: '30대 초반', table_no: 1 } },
  { label: '이심전심', hint: '가까운 지역', force: 'telepathy', other: { region: 'gg_south', tags: ['러닝', '게임'], age_band: '20대 후반', table_no: 2 } },
  { label: '지역 퀴즈', hint: '먼 지역', force: 'quiz', other: { region: 'gyeongnam', tags: ['맛집'], age_band: '30대 중반', table_no: 3 } },
  { label: '반응속도 대결', hint: '공통점 0개 · +2', force: 'reaction', other: { region: 'abroad', tags: ['골프'], age_band: '40대 이상', relation: '가족·친척', mbti: 'ISTJ', table_no: 4 } },
  { label: '거짓말 탐지기', hint: '둘 다 문장 작성', force: 'lie', other: { region: 'gg_north', tags: ['여행'], age_band: '20대 후반', table_no: 2 }, lies: true },
];
const BOT_COMMONS = ['둘 다 막내', '둘 다 고양이파', '둘 다 민초 반대', '둘 다 아침형', 'MBTI 첫 글자 같음'];
const rnd = (n) => Math.floor(Math.random() * n);

function botAnswer(rounds, oppId) {
  return rounds.map((r) => {
    if (r.type === 'impression') {
      const a = rnd(IMPRESSIONS.length); let b = rnd(IMPRESSIONS.length); if (b === a) b = (a + 1) % IMPRESSIONS.length;
      return { kw: [a, b], mbti: ['EI', 'SN', 'TF', 'JP'].map((p) => p[rnd(2)]).join('') };
    }
    if (r.type === 'telepathy') return { mine: r.qs.map(() => rnd(4)), guess: r.qs.map(() => rnd(4)) };
    if (r.type === 'quiz') return { quiz: r[oppId].map(() => rnd(4)) };
    if (r.type === 'reaction') return { ms: 180 + rnd(260) };
    if (r.type === 'lie') return { pick: rnd(3) };
    if (r.type === 'aboutme') return { mine: r.qs.map(() => rnd(4)), guess: r.qs.map(() => rnd(4)) };
    if (r.type === 'datecourse') return { picks: DATE_COURSE.map(() => rnd(4)) };
    if (r.type === 'common') return { items: BOT_COMMONS.slice(0, 2 + rnd(3)) };
    return {};
  });
}

export default function GameTest() {
  const [preset, setPreset] = useState(null);
  const [myRegion, setMyRegion] = useState(ME.region);
  const [seed, setSeed] = useState(0);
  const [st, setSt] = useState({ my: null, their: null, detect: null });

  const me = { ...ME, region: myRegion, ...(preset?.lies ? MY_LIES : {}) };
  const opp = preset && {
    id: `b-other-${seed}`, nickname: '테스트상대', gender: 'F', relation: '신부 학교', mbti: 'INFJ',
    intro: '요즘 러닝 크루 찾는 중!', hidden_food: '고기', hidden_weekend: '집콕', tp_answers: { yt: '침착맨' },
    ...preset.other, ...(preset.lies ? OPP_LIES : {}),
  };
  const game = useMemo(() => (opp ? buildGame(me, opp, preset.force) : null), [seed, myRegion, preset]);

  function start(p) { setPreset(p); setSeed((s) => s + 1); setSt({ my: null, their: null, detect: null }); }
  function submit(ans) {
    ans = fillAnswer(game.payload, me, ans);
    setSt((s) => ({ ...s, my: ans }));
    setTimeout(() => setSt((s) => ({ ...s, their: botAnswer(game.payload.rounds, opp.id) })), 1500);
  }
  async function detect(field, value) {
    const res = applyDetect(st.detect, opp, field, value);
    setSt((s) => ({ ...s, detect: res.state }));
    return { lastHit: res.ok ? res.hit : null };
  }

  let d = null;
  if (opp && game) {
    const done = !!(st.my && st.their);
    d = {
      ...makeView(me, opp, {
        a: me.id, b: opp.id, payload: game.payload, a_answer: st.my, b_answer: st.their,
        completed_at: done ? 'now' : null, points: done ? points(me, opp) : null, a_detect: st.detect,
      }),
      test: true,
    };
  }

  return (
    <>
      <Top title="게임 테스트" sub="QR을 찍었다고 치고 바로 해보기 · 점수/DB에 기록 안 됨" />
      <div className="wrap">
        <div className="card">
          <h2>2라운드 게임 고르기</h2>
          <p className="muted" style={{ marginTop: 0 }}>1라운드는 항상 <b>첫인상 게임</b>이에요.</p>
          <div className="row">
            {PRESETS.map((p) => (
              <button key={p.label} className={`btn ${preset === p ? '' : 'ghost'}`} style={{ flexDirection: 'column', gap: 0, minHeight: 64 }}
                onClick={() => { setMyRegion('seoul'); start(p); }}>
                {p.label}<span className="hint" style={{ color: 'inherit', opacity: .8 }}>{p.hint}</span>
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 4 }}>
            <div>
              <label htmlFor="mr">내 지역</label>
              <select id="mr" value={myRegion} onChange={(e) => { setMyRegion(e.target.value); setSeed((s) => s + 1); setSt({ my: null, their: null, detect: null }); }}>
                {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="or">상대 지역</label>
              <select id="or" value={preset?.other.region || ''} onChange={(e) => start({ ...(preset || PRESETS[4]), force: undefined, lies: false, other: { ...(preset || PRESETS[4]).other, region: e.target.value } })}>
                <option value="" disabled>선택</option>
                {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          </div>
          {d && <p className="muted" style={{ marginBottom: 0 }}>{REL[d.relation]} → 2라운드: <b>{{ telepathy: '이심전심', quiz: '지역 퀴즈', reaction: '반응속도 대결', lie: '거짓말 탐지기', aboutme: '나를 맞혀봐', datecourse: '데이트 코스 궁합', common: '60초 공통점 찾기' }[d.rounds[1]?.type]}</b></p>}
          {d && <div style={{ marginTop: 10 }}><button className="btn ghost" onClick={() => start(preset)}>문제 새로 섞어서 다시하기</button></div>}
          <p className="muted" style={{ marginBottom: 0 }}>탐정 게임 정답(테스트 상대): 고기 / 집콕</p>
        </div>

        {d ? <Encounter key={`${opp.id}-${myRegion}`} d={d} submit={submit} detect={detect} /> : <p className="muted center">위에서 게임을 골라주세요</p>}

        <div style={{ marginTop: 16 }}><Link className="btn ghost" href="/admin">관리자로 돌아가기</Link></div>
      </div>
    </>
  );
}
