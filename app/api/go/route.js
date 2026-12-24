import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { sendPush } from '@/lib/push';
import { linePush } from '@/lib/approach';
export const dynamic = 'force-dynamic';

// Puts the 1 to 3 lines you picked on the lock screen, one notification each. Coach stays quiet for the next 25 minutes. No AI.
export async function POST(req) {
  if (!authed(req)) return deny();
  const b = await body(req);
  const lines = (Array.isArray(b.lines) ? b.lines : []).map((l) => String(l || '').trim().slice(0, 160)).filter(Boolean).slice(0, 3);
  if (!lines.length) return Response.json({ error: 'Pick a line first.' }, { status: 400 });
  const state = await loadState();
  state.out = { n: Math.min(29, Math.max(0, +b.n || 0)), at: Date.now(), lines };
  let sent = 0;
  for (let i = lines.length - 1; i >= 0; i--) sent = await sendPush(state, { ...linePush(lines[i]), tag: `line${i}`, url: '/?tab=play&open=approach', urgent: true }); // last one first, so your first pick is on top
  await saveState(state);
  return Response.json({ ok: true, sent, out: state.out });
}
