import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, toMin, materialize, focusMinutes, pickTask, nice12 } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// Small read-out for the lock-screen widget (Scriptable): what's running, what's next, minutes today.
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  if (materialize(state, n.date)) await saveState(state);
  const day = state.days[n.date];
  const open = (day.blocks || []).filter((b) => !b.done && !b.skipped).sort((a, b) => toMin(a.start) - toMin(b.start));
  const cur = open.find((b) => toMin(b.start) <= n.mins && n.mins < toMin(b.end));
  const next = open.find((b) => toMin(b.start) > n.mins);
  const f = day.focus;
  const pick = !f && !cur ? pickTask(state, n.date, n.mins) : null;
  return Response.json({
    focus: f ? { title: f.title, detail: f.detail || '', startedAt: f.startedAt, mins: focusMinutes(f) } : null,
    current: cur ? { title: cur.title, detail: cur.detail || '', until: nice12(cur.end), important: !!cur.important } : null,
    pick: pick ? { title: pick.title } : null,
    next: next ? { title: next.title, at: nice12(next.start) } : null,
    started: day.started || 0,
    focusedMins: (day.focusMins || 0) + (f ? focusMinutes(f) : 0),
    quiet: !!state.settings?.quiet,
  });
}
