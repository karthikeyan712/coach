import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, planDay, remindersFor, toMin, addDays, materialize, isQuiet } from '@/lib/coach';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Tasks you added yourself, fixed-routine tasks, finished tasks and (today) past tasks are kept when the AI plans.
function keepers(day, isToday, mins) {
  return (day?.blocks || []).filter((b) => b.done || b.source === 'manual' || b.source === 'routine' || (isToday && toMin(b.end) <= mins));
}

async function build(state, date, extra) {
  const n = now();
  const isToday = date === n.date;
  materialize(state, date);
  const prev = state.days[date];
  const keep = keepers(prev, isToday, n.mins);
  const day = await planDay(state, extra, { keep, date });
  const keepIds = new Set(keep.map((b) => b.id));
  const fresh = day.blocks.filter((b) => (!isToday || toMin(b.start) >= n.mins - 5) && !keep.some((k) => toMin(b.start) < toMin(k.end) && toMin(k.start) < toMin(b.end)));
  day.blocks = [...keep, ...fresh.filter((b) => !keepIds.has(b.id))].sort((a, b) => toMin(a.start) - toMin(b.start));
  // Keep everything the day already tracks (starts, slips, focus, courage...), replace only the plan.
  state.days[date] = { ...(prev || {}), ...day, courage: prev?.courage?.length ? prev.courage : day.courage, distractions: prev?.distractions || 0, plans: (prev?.plans || 0) + 1 };
  day.plans = state.days[date].plans;
  await saveState(state);
  return day;
}

// GET: morning Shortcut. Plans today if the AI hasn't yet, then returns what to say (nothing when silent).
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  let day = state.days[n.date];
  if (!day?.planned) {
    try { day = await build(state, n.date, ''); }
    catch (e) {
      const msg = `Good morning ${state.profile.name}. I couldn't reach Gemini to plan today. No problem: open Coach and tap Start.`;
      return Response.json({ say: isQuiet(state) ? '' : msg, note: msg, reminders: [], error: String(e) });
    }
  }
  return Response.json({ say: isQuiet(state) ? '' : day.briefing, note: day.briefing, quiet: isQuiet(state) ? 'yes' : 'no', reminders: remindersFor(day) });
}

// POST from the app: { extra?, which?: 'today' | 'tomorrow' }
export async function POST(req) {
  if (!authed(req)) return deny();
  const { extra, which } = await body(req);
  const state = await loadState();
  const n = now();
  const date = which === 'tomorrow' ? addDays(n.date, 1) : n.date;
  // Planning brake: plan once; re-planning needs a reason, and stops after 3.
  const plans = state.days[date]?.plans || 0;
  if (plans >= 3) return Response.json({ error: "You've planned this day 3 times. No more planning: go to Now and tap Start." }, { status: 429 });
  if (plans >= 1 && !(extra || '').trim()) return Response.json({ error: 'Already planned once. Write what changed, then re-plan.' }, { status: 400 });
  try {
    const day = await build(state, date, extra);
    return Response.json({ ok: true, day });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 502 });
  }
}
