import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { addGoalBlocks, nextGoalTasks } from '@/lib/goals';
import { now, planDay, remindersFor, toMin, addDays, materialize, isQuiet, fitBlocks, splitNotes, hmOf, usualHours, morningLine, uid } from '@/lib/coach';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Tasks you added yourself, fixed-routine tasks, finished tasks and (today) past tasks are kept when the AI plans.
function keepers(day, isToday, mins) {
  return (day?.blocks || []).filter((b) => b.done || b.source === 'manual' || b.source === 'routine' || (isToday && toMin(b.end) <= mins));
}

async function build(date, extra, { simple = false } = {}) {
  const n = now();
  const isToday = date === n.date;
  const state = await loadState();
  materialize(state, date);
  const goalTitles = [...(state.days[date].blocks || []).filter((b) => b.goalTaskId).map((b) => b.title), ...nextGoalTasks(state, date, 2).map((t) => t.text)];
  let day;
  if (simple) {
    const from = isToday ? n.mins + 5 : toMin(usualHours(state).wake) + 60;
    const items = splitNotes(extra);
    if (!items.length) throw new Error('Write at least one thing to do.');
    day = { date, goal: items[0], blocks: items.map((title, i) => ({ id: uid(), title, detail: '', type: 'work', start: hmOf(from + i * 75), end: hmOf(from + i * 75 + 60), important: i === 0, asked: true, done: false, source: 'manual' })), from };
  } else {
    day = await planDay(state, extra, { keep: keepers(state.days[date], isToday, n.mins), date, goalTitles });
  }
  // The AI takes a while: load again so nothing you (or the notifier) changed meanwhile is lost.
  const fresh = await loadState();
  materialize(fresh, date);
  const prev = fresh.days[date];
  const keep = simple ? prev.blocks : keepers(prev, isToday, n.mins);
  const goalOpen = simple ? [] : prev.blocks.filter((b) => b.goalTaskId && !keep.includes(b)); // may move, never lost
  const flex = day.blocks.filter((b) => !keep.some((k) => k.title.trim().toLowerCase() === b.title.trim().toLowerCase()));
  // Things you asked for are placed first, then the rest around them. Clashes move to the next free slot instead of vanishing.
  const from = isToday ? n.mins : 0;
  const limit = 27 * 60;
  const a = fitBlocks(keep, flex.filter((b) => b.asked), from, limit);
  // Then 1 or 2 goal tasks, if the day has room.
  const g = fitBlocks([...keep, ...a.placed], goalOpen, from, limit);
  prev.blocks = [...keep, ...a.placed, ...g.placed];
  const goalNew = addGoalBlocks(fresh, date, isToday ? n.mins + 15 : toMin(usualHours(fresh).wake) + 60, uid);
  const fixed = prev.blocks;
  const b = fitBlocks(fixed, flex.filter((x) => !x.asked), from, Math.max(24 * 60, isToday ? n.mins + 180 : 0));
  const added = a.placed.length + b.placed.length + goalNew.length;
  if (a.left.length) fresh.inbox.push(...a.left.map((x) => ({ id: uid(), text: x.title, step: x.detail, important: x.important, done: false, created: Date.now() })));
  const { blocks: _b, from: _f, ...info } = day;
  if (!info.goal) delete info.goal;
  // Keep everything the day already tracks (starts, slips, focus, courage...), replace only the plan.
  const saved = { ...prev, ...info, ...(prev.goalMine && prev.goal ? { goal: prev.goal } : {}), blocks: [...fixed, ...b.placed].sort((x, y) => toMin(x.start) - toMin(y.start)), plans: (prev.plans || 0) + (simple ? 0 : 1) };
  fresh.days[date] = saved;
  await saveState(fresh);
  return { day: saved, added, goalTasks: goalNew.length, state: fresh };
}

// GET: morning Shortcut. Plans today if the AI hasn't yet, then returns the morning line (nothing when silent).
export async function GET(req) {
  if (!authed(req)) return deny();
  let state = await loadState();
  const n = now();
  if (!state.days[n.date]?.planned) {
    try { ({ state } = await build(n.date, '')); } catch {} // no AI today: the morning line still works
  }
  const note = morningLine(state, n.date);
  const quiet = isQuiet(state);
  return Response.json({ say: quiet ? '' : note, note, quiet: quiet ? 'yes' : 'no', reminders: remindersFor(state.days[n.date] || { date: n.date, blocks: [] }) });
}

// POST from the app: { extra?, which?: 'today' | 'tomorrow', simple?: true (no AI, just split the text into tasks) }
export async function POST(req) {
  if (!authed(req)) return deny();
  const { extra = '', which, simple } = await body(req);
  const state = await loadState();
  const n = now();
  const date = which === 'tomorrow' ? addDays(n.date, 1) : n.date;
  if (!simple && which !== 'tomorrow' && n.mins >= 23 * 60) return Response.json({ error: 'Today is over. Plan tomorrow instead.' }, { status: 400 });
  // Planning brake: plan once; re-planning needs a reason, and stops after 3.
  const plans = state.days[date]?.plans || 0;
  if (!simple && plans >= 3) return Response.json({ error: "You've planned this day 3 times. No more planning: go to Now and tap Start." }, { status: 429 });
  if (!simple && plans >= 1 && !(extra || '').trim()) return Response.json({ error: 'Already planned once. Write what changed, then re-plan.' }, { status: 400 });
  try {
    const { day, added, goalTasks } = await build(date, extra, { simple });
    return Response.json({ ok: true, day, added, goalTasks, date });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 502 });
  }
}
