import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { addGoalBlocks } from '@/lib/goals';
import { now, toMin, addDays, materialize, isAsleep, closeFocus, morningLine, fitBlocks, uid, DAY_START } from '@/lib/coach';
export const dynamic = 'force-dynamic';

const HOUR = 3600000;
const MAX_SLEEP = 8 * 60; // never log more than 8 hours, however late the app is opened
const lenOf = (slept, woke) => { const m = (s) => { const [h, x] = s.split(':').map(Number); return h * 60 + x; }; return (m(woke) - m(slept) + 1440) % 1440; };
const isHm = (x) => /^\d\d:\d\d$/.test(x || '');

// Writes last night into the log (one entry per morning).
function log(state, entry) {
  state.sleepLog = [...(state.sleepLog || []).filter((e) => e.date !== entry.date), entry].sort((a, b) => a.date.localeCompare(b.date));
}

function wakeUp(state) {
  const n = now();
  // Up before 4 AM still belongs to the night: log it on the coming day.
  const date = n.mins >= 1440 ? addDays(n.date, 1) : n.date;
  const slept = isAsleep(state) ? now(new Date(state.sleeping.at)).hm : null;
  const mins = slept ? Math.min(MAX_SLEEP, Math.round((Date.now() - state.sleeping.at) / 60000)) : null;
  const entry = slept ? { date, slept, woke: now(new Date(state.sleeping.at + mins * 60000)).hm, mins } : null;
  if (entry) log(state, entry);
  state.sleeping = null;
  materialize(state, date);
  const day = state.days[date];
  day.wokeAt = n.hm; // when you opened the app: nudges count from here
  // Woke later than the plan expected: move the AI's tasks after the wake-up time. Your own times stay.
  const from = Math.max(DAY_START, n.mins >= 1440 ? 0 : n.mins) + 30;
  const flex = day.blocks.filter((b) => !b.done && ['ai', 'goal'].includes(b.source));
  if (flex.some((b) => toMin(b.start) < from)) {
    const fixed = day.blocks.filter((b) => !flex.includes(b));
    const { placed, left } = fitBlocks(fixed, flex, from, 25 * 60);
    day.blocks = [...fixed, ...placed].sort((a, b) => toMin(a.start) - toMin(b.start));
    state.inbox.push(...left.filter((b) => !b.goalTaskId && (b.type === 'work' || b.important)).map((b) => ({ id: uid(), text: b.title, step: b.detail || '', important: b.important, done: false, created: Date.now() })));
  }
  if (!day.goalFilled) addGoalBlocks(state, date, from + 30, uid);
  day.opened = true;
  return { woke: true, entry, goal: day.goal || '', say: morningLine(state, date) };
}

// POST { action: 'sleep' | 'cancel' | 'wake' | 'open' | 'edit', slept?, woke? }
export async function POST(req) {
  if (!authed(req)) return deny();
  const b = await body(req);
  const state = await loadState();
  const n = now();
  let out = { ok: true };
  if (b.action === 'sleep') {
    for (const d of Object.values(state.days)) closeFocus(d); // a running timer ends here
    state.sleeping = { at: Date.now() };
    out.wakeAt = Date.now() + 8 * HOUR;
  } else if (b.action === 'cancel') {
    state.sleeping = null;
  } else if (b.action === 'wake') {
    out = { ok: true, ...wakeUp(state) };
  } else if (b.action === 'open') {
    // First time you open the app after sleeping = your wake-up time.
    const slept = isAsleep(state);
    if (slept && Date.now() - state.sleeping.at >= 4 * HOUR) out = { ok: true, ...wakeUp(state) };
    else if (!slept && !state.days[n.date]?.opened && n.mins < 13 * 60) out = { ok: true, ...wakeUp(state) }; // first open today: morning card and goal tasks, no sleep logged
    else return Response.json({ ok: true, woke: false });
  } else if (b.action === 'edit') {
    if (!isHm(b.woke) || (b.slept && !isHm(b.slept))) return Response.json({ error: 'Pick both times.' }, { status: 400 });
    const date = n.date;
    log(state, { date, slept: b.slept || null, woke: b.woke, mins: b.slept ? Math.min(MAX_SLEEP, lenOf(b.slept, b.woke)) : null });
    if (state.days[date]) state.days[date].wokeAt = b.woke;
  } else return Response.json({ error: 'Unknown action' }, { status: 400 });
  await saveState(state);
  return Response.json(out);
}
