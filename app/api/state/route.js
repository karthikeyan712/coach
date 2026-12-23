import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, locate, COURAGE_LADDER, addDays, materialize } from '@/lib/coach';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  const tomorrow = addDays(n.date, 1);
  const changed = [materialize(state, n.date), materialize(state, tomorrow)].some(Boolean);
  if (changed) await saveState(state);
  return Response.json({ state, now: n, tomorrow, ladderSize: COURAGE_LADDER.length, ladder: COURAGE_LADDER, ...locate(state.days[n.date], n.mins) });
}

// Merge a partial update: { profile?, settings?, inbox?, goals?, goalTasks?, routines?, ideas?, courageLevel?, courageTries?, courageLog?, day?, days?: [] }
export async function PUT(req) {
  if (!authed(req)) return deny();
  const patch = await body(req);
  const state = await loadState();
  if (patch.profile) state.profile = { ...state.profile, ...patch.profile };
  if (patch.settings) state.settings = { ...state.settings, ...patch.settings };
  if (Array.isArray(patch.inbox)) state.inbox = patch.inbox;
  if (Array.isArray(patch.routines)) state.routines = patch.routines;
  if (Array.isArray(patch.goals)) state.goals = patch.goals;
  if (Array.isArray(patch.goalTasks)) state.goalTasks = patch.goalTasks;
  if (Array.isArray(patch.ideas)) state.ideas = patch.ideas;
  if (Array.isArray(patch.courageLog)) state.courageLog = patch.courageLog;
  if (typeof patch.courageTries === 'number') state.courageTries = Math.max(0, patch.courageTries);
  if (typeof patch.courageLevel === 'number') state.courageLevel = Math.min(10, Math.max(1, patch.courageLevel));
  for (const d of [patch.day, ...(patch.days || [])]) {
    if (d?.date) state.days[d.date] = { ...(state.days[d.date] || {}), ...d };
  }
  await saveState(state);
  return Response.json({ ok: true });
}
