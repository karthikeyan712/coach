import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { sendPush } from '@/lib/push';
import { linePush } from '@/lib/approach';
export const dynamic = 'force-dynamic';

// "I'm going now": puts your line on the lock screen, alone. /api/tick swaps it for the second line 5 minutes later. No AI.
export async function POST(req) {
  if (!authed(req)) return deny();
  const b = await body(req);
  const line = String(b.line || '').trim().slice(0, 160), next = String(b.next || '').trim().slice(0, 160);
  if (!line) return Response.json({ error: 'Pick a line first.' }, { status: 400 });
  const state = await loadState();
  state.out = { n: Math.min(29, Math.max(0, +b.n || 0)), at: Date.now(), line, next };
  if (state.approach?.carry && state.approach.carry === next) delete state.approach.carry; // it goes with you now
  const sent = await sendPush(state, { ...linePush(line), tag: 'line', url: '/?tab=play&open=approach', urgent: true });
  await saveState(state);
  return Response.json({ ok: true, sent, out: state.out });
}
