import { j, scoreboard } from '@/lib/server';

export const dynamic = 'force-dynamic';

// TV용: TOP 5 닉네임만 공개
export async function GET() {
  const { list, games } = await scoreboard();
  return j({
    top: list.slice(0, 5).map(({ nickname, score, count, rank }) => ({ nickname, score, count, rank })),
    players: list.length,
    games,
  });
}
