import { db, getMe, j, readJson, scoreboard } from '@/lib/server';
import { REGIONS, AGE_BANDS, RELATIONS, TAGS, MBTIS, HIDDEN_FOOD, HIDDEN_WEEKEND, ALL_TELEPATHY, ABOUT_ME } from '@/lib/data';
import { tpMissing } from '@/lib/game';

export const dynamic = 'force-dynamic';

export async function GET() {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  const { list } = await scoreboard();
  const row = list.find((r) => r.id === me.id);
  const { token, pin, ...safe } = me;
  safe.hasPin = !!pin;
  return j({ me: safe, stats: { score: row?.score || 0, count: row?.count || 0, rank: row?.rank || null, total: list.length } });
}

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const oneOf = (v, arr) => (arr.includes(v) ? v : null);

export async function PUT(req) {
  const me = await getMe();
  if (!me) return j({ error: 'login' }, 401);
  const b = await readJson(req);
  // 처음 저장할 때 본인이 PIN 4자리를 정함 (다시 로그인할 때 닉네임 + PIN)
  const needPin = !me.pin;
  if (needPin && !/^\d{4}$/.test(String(b.pin || ''))) return j({ error: 'PIN 4자리 숫자를 정해주세요', pin_required: true }, 400);
  const p = {
    nickname: str(b.nickname, 12) || null,
    gender: oneOf(b.gender, ['M', 'F']),
    age_band: oneOf(b.age_band, AGE_BANDS),
    region: oneOf(b.region, REGIONS.map((r) => r.id)),
    relation: oneOf(b.relation, RELATIONS),
    tags: Array.isArray(b.tags) ? [...new Set(b.tags.filter((t) => TAGS.includes(t)))].slice(0, 6) : [],
    mbti: oneOf(b.mbti, MBTIS),
    intro: str(b.intro, 60) || null,
    hidden_food: oneOf(b.hidden_food, HIDDEN_FOOD),
    hidden_weekend: oneOf(b.hidden_weekend, HIDDEN_WEEKEND),
    like_opt_in: !!b.like_opt_in,
    interest: oneOf(b.interest, ['M', 'F', 'ALL']),
    contact: str(b.contact, 40) || null,
    tp_answers: {
      ...Object.fromEntries([...ALL_TELEPATHY, ...ABOUT_ME]
        .filter((t) => Number.isInteger(b.tp_answers?.[t.id]) && b.tp_answers[t.id] >= 0 && b.tp_answers[t.id] < t.o.length)
        .map((t) => [t.id, b.tp_answers[t.id]])),
      ...(str(b.tp_answers?.yt, 30) ? { yt: str(b.tp_answers.yt, 30) } : {}), // 최애 유튜브 채널 (선택, 공개)
    },
    tl_items: Array.isArray(b.tl_items) ? b.tl_items.slice(0, 3).map((t) => str(t, 40)) : null,
    tl_lie: Number.isInteger(b.tl_lie) && b.tl_lie >= 0 && b.tl_lie < 3 ? b.tl_lie : null,
  };
  // 거짓말 탐지기 문장은 선택: 하나라도 쓰면 3개 + 거짓 표시까지 필요
  const tlAny = p.tl_items && p.tl_items.some(Boolean);
  if (!tlAny) { p.tl_items = null; p.tl_lie = null; }
  const missing = [];
  if (!p.nickname) missing.push('닉네임');
  if (!p.gender) missing.push('성별');
  if (!p.age_band) missing.push('연령대');
  if (!p.region) missing.push('지역');
  if (!p.relation) missing.push('신랑신부와의 관계');
  if (!p.tags.length) missing.push('관심사 1개 이상');
  if (!p.hidden_food || !p.hidden_weekend) missing.push('숨은 질문 2개');
  if (tpMissing(p)) missing.push(`이심전심·나를 맞혀봐 질문 ${tpMissing(p)}개`);
  if (p.like_opt_in && (!p.interest || !p.contact)) missing.push('호감 표시용 관심 상대·연락처');
  if (tlAny && (p.tl_items.length !== 3 || !p.tl_items.every(Boolean) || p.tl_lie === null)) missing.push('거짓말 탐지기 문장 3개와 거짓 표시');
  p.profile_done = missing.length === 0;

  const { data: dup } = await db().from('guests').select('id').eq('nickname', p.nickname || '').neq('id', me.id).maybeSingle();
  if (p.nickname && dup) return j({ error: '이미 쓰는 닉네임이에요' }, 409);

  if (needPin) p.pin = String(b.pin);
  const { error } = await db().from('guests').update(p).eq('id', me.id);
  if (error) return j({ error: '저장 실패' }, 500);
  return j({ ok: true, profile_done: p.profile_done, missing });
}
