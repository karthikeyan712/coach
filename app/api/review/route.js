import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, review, uid } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// Evening review: {wins, score, note}. Moves unfinished work back to the task list, levels up courage.
export async function POST(req) {
  if (!authed(req)) return deny();
  const input = await body(req);
  const state = await loadState();
  const n = now();
  const day = state.days[n.date] || { date: n.date, blocks: [] };
  const say = await review(state, input);
  for (const b of day.blocks || []) {
    if (b.important && !b.done && !state.inbox.some((t) => t.text === b.title && !t.done)) state.inbox.push({ id: uid(), text: b.title, important: true, done: false, created: Date.now() });
  }
  for (const b of day.bigThree || []) {
    if (!b.done && !state.inbox.some((t) => t.text === b.text && !t.done)) state.inbox.push({ id: uid(), text: b.text, done: false, created: Date.now() });
  }
  const allCourage = (day.courage || []).length && day.courage.every((c) => c.done);
  state.courageStreak = allCourage ? (state.courageStreak || 0) + 1 : 0;
  let levelUp = false;
  if (state.courageStreak >= 3 && state.courageLevel < 10) { state.courageLevel += 1; state.courageStreak = 0; levelUp = true; }
  day.review = { ...input, say, at: n.hm };
  state.days[n.date] = day;
  await saveState(state);
  return Response.json({ say: levelUp ? `${say} Also: three days of courage reps in a row. You're levelling up.` : say, levelUp });
}
