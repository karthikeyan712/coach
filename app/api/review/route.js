import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, review, uid } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// Evening review: {wins, score, note}. Moves unfinished must-dos back to the task list (counting it as one more delay).
export async function POST(req) {
  if (!authed(req)) return deny();
  const input = await body(req);
  const state = await loadState();
  const n = now();
  const day = state.days[n.date] || { date: n.date, blocks: [] };
  const say = await review(state, input);
  for (const b of day.blocks || []) {
    if (b.important && !b.done && !state.inbox.some((t) => t.text === b.title && !t.done)) state.inbox.push({ id: uid(), text: b.title, step: b.detail || '', important: true, done: false, skips: (b.skips || 0) + 1, created: Date.now() });
  }
  for (const b of day.bigThree || []) {
    if (!b.done && !state.inbox.some((t) => t.text === b.text && !t.done)) state.inbox.push({ id: uid(), text: b.text, done: false, created: Date.now() });
  }
  day.review = { ...input, say, at: n.hm };
  state.days[n.date] = day;
  await saveState(state);
  return Response.json({ say });
}
