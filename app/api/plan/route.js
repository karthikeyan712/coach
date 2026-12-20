import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, planDay, remindersFor, toMin } from '@/lib/coach';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// GET: morning Shortcut. Plans the day if not planned, returns what to say + reminders to create.
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  let day = state.days[n.date];
  if (!day?.blocks?.length) {
    try {
      day = await planDay(state);
      state.days[n.date] = day;
      await saveState(state);
    } catch (e) {
      return Response.json({ say: `Good morning ${state.profile.name}. I couldn't reach Gemini to plan today. Open Coach and tap Plan my day.`, quiet: state.settings.quiet ? 'yes' : 'no', reminders: [], error: String(e) });
    }
  }
  return Response.json({ say: day.briefing, quiet: state.settings.quiet ? 'yes' : 'no', reminders: remindersFor(day), bigThree: day.bigThree.map((b) => b.text) });
}

// POST: from the app. { extra?: string } -> fresh plan for today.
export async function POST(req) {
  if (!authed(req)) return deny();
  const { extra } = await body(req);
  const state = await loadState();
  try {
    const n = now();
    const prev = state.days[n.date];
    // Re-plan keeps what is already done or already over, and only replans the rest of today.
    const keep = (prev?.blocks || []).filter((b) => b.done || toMin(b.end) <= n.mins);
    const day = await planDay(state, extra, { keep });
    day.blocks = [...keep, ...day.blocks.filter((b) => toMin(b.start) >= n.mins - 5)].sort((a, b) => toMin(a.start) - toMin(b.start));
    if (prev) {
      day.distractions = prev.distractions || 0;
      if (prev.courage?.length) day.courage = prev.courage;
    }
    state.days[day.date] = day;
    await saveState(state);
    return Response.json({ ok: true, day });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 502 });
  }
}
