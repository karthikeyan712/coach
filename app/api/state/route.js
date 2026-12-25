import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, locate, addDays, materialize } from '@/lib/coach';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  const tomorrow = addDays(n.date, 1);
  const changed = [materialize(state, n.date), materialize(state, tomorrow)].some(Boolean);
  if (changed) await saveState(state);
  return Response.json({ state, now: n, tomorrow, ...locate(state.days[n.date], n.mins) });
}

// Merge a partial update: { profile?, settings?, inbox?, goals?, goalTasks?, routines?, ideas?, playStep?, mystery?, courageLog?, day?, days?: [] }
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
  if (typeof patch.playStep === 'number') state.playStep = Math.max(0, patch.playStep);
  if (patch.audit) state.audit = { ...state.audit, ...patch.audit };
  if (Array.isArray(patch.chatLog)) state.chatLog = patch.chatLog;
  if (patch.approach && Array.isArray(patch.approach.log)) state.approach = { at: Math.min(30, Math.max(0, Number(patch.approach.at) || 0)), log: patch.approach.log, ...(patch.approach.carry ? { carry: String(patch.approach.carry).slice(0, 160) } : {}) };
  if (patch.spark) { // each part merges on its own, so two quick taps never lose a line
    const s = { ...(state.spark || {}) }, p = patch.spark;
    for (const k of ['known', 'mine', 'drills']) if (p[k]) s[k] = { ...(s[k] || {}), ...p[k] };
    if (Array.isArray(p.went)) s.went = p.went.slice(-200);
    if (typeof p.place === 'string') s.place = p.place;
    state.spark = s;
  }
  if ('out' in patch) state.out = patch.out;
  if (Array.isArray(patch.favs)) state.favs = patch.favs;
  if ('mystery' in patch) state.mystery = patch.mystery;
  for (const d of [patch.day, ...(patch.days || [])]) {
    if (d?.date) state.days[d.date] = { ...(state.days[d.date] || {}), ...d };
  }
  await saveState(state);
  return Response.json({ ok: true });
}
