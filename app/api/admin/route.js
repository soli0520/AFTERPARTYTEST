import { db, j, MODES, readJson, scoreboard, windows } from '@/lib/server';

export const dynamic = 'force-dynamic';

const ok = (req) => process.env.ADMIN_KEY && req.headers.get('x-admin-key') === process.env.ADMIN_KEY;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rand = (n, chars) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => chars[x % chars.length]).join('');

export async function GET(req) {
  if (!ok(req)) return j({ error: 'unauthorized' }, 401);
  const [{ data }, { list }, w] = await Promise.all([
    db().from('guests').select('id,code,token,pin,name,table_no,nickname,profile_done,like_opt_in').order('created_at'),
    scoreboard(),
    windows(),
  ]);
  const sc = Object.fromEntries(list.map((r) => [r.id, r]));
  return j({ windows: w, guests: (data || []).map((g) => ({ ...g, score: sc[g.id]?.score || 0, count: sc[g.id]?.count || 0 })) });
}

export async function POST(req) {
  if (!ok(req)) return j({ error: 'unauthorized' }, 401);
  const body = await readJson(req);

  if (body.action === 'create') {
    // 한 줄에 "이름,테이블번호"
    const rows = String(body.lines || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [name, t] = l.split(/[,\t]/).map((s) => s.trim());
      return { name: name.slice(0, 30), table_no: parseInt(t, 10) || null };
    });
    const { data: existing } = await db().from('guests').select('code');
    const used = new Set((existing || []).map((g) => g.code));
    const insert = rows.map((r) => {
      let code;
      do { code = rand(4, ALPHA); } while (used.has(code));
      used.add(code);
      return { ...r, code, token: rand(24, ALPHA + 'abcdefghijkmnpqrstuvwxyz'), pin: '' }; // PIN은 하객이 첫 저장 때 직접 정함
    });
    if (!insert.length) return j({ error: '입력된 이름이 없어요' }, 400);
    const { error } = await db().from('guests').insert(insert);
    if (error) return j({ error: error.message }, 500);
    return j({ ok: true, created: insert.length });
  }

  if (body.action === 'setting' && ['like_mode', 'result_mode'].includes(body.key) && MODES.includes(body.value)) {
    const { error } = await db().from('settings').upsert({ key: body.key, value: body.value });
    if (error) return j({ error: error.message }, 500);
    return j({ ok: true });
  }

  if (body.action === 'delete_guest' && body.id) {
    await db().from('guests').delete().eq('id', body.id);
    return j({ ok: true });
  }

  if (body.action === 'wipe' && body.confirm === '전체삭제') {
    const none = '00000000-0000-0000-0000-000000000000';
    await db().from('likes').delete().neq('from_id', none);
    await db().from('encounters').delete().neq('id', none);
    await db().from('guests').delete().neq('id', none);
    return j({ ok: true });
  }

  return j({ error: 'unknown action' }, 400);
}
