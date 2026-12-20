import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, locate, COURAGE_LADDER } from '@/lib/coach';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  return Response.json({ state, now: n, ladderSize: COURAGE_LADDER.length, ladder: COURAGE_LADDER, ...locate(state.days[n.date], n.mins) });
}

// Merge a partial update: { profile?, settings?, inbox?, courageLevel?, day? }
export async function PUT(req) {
  if (!authed(req)) return deny();
  const patch = await body(req);
  const state = await loadState();
  if (patch.profile) state.profile = { ...state.profile, ...patch.profile };
  if (patch.settings) state.settings = { ...state.settings, ...patch.settings };
  if (Array.isArray(patch.inbox)) state.inbox = patch.inbox;
  if (typeof patch.courageLevel === 'number') state.courageLevel = Math.min(10, Math.max(1, patch.courageLevel));
  if (patch.day?.date) state.days[patch.day.date] = { ...(state.days[patch.day.date] || {}), ...patch.day };
  await saveState(state);
  return Response.json({ ok: true, state });
}
