// Goals and their step-by-step tasks. Plain functions, no AI, shared by the server and the app.
// goal: { id, text, term: 'short' | 'long', created, due, done }
// goal task: { id, goalId, text, step, mins, perWeek (0 = do once), done, doneBy, doneDates: [] }
export const DAY_START = 4 * 60; // a day runs 4 AM to 4 AM; 1 AM = minute 1500
export const MAX_TASK = 60; // no task runs longer than an hour
export const toMin = (hm) => { const [h, m] = (hm || '0:0').split(':').map(Number); const t = h * 60 + m; return t < DAY_START ? t + 1440 : t; };
export const hmOf = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const TERMS = { short: { name: 'Short-term', hint: '2 weeks', days: 14 }, long: { name: 'Long-term', hint: '1 month', days: 30 } };
const addDays = (date, n) => { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 86400000);

export const newGoal = (id, text, term, today) => ({ id, text, term, created: today, due: addDays(today, TERMS[term].days), done: false });

// Fit flexible blocks into the free gaps around fixed ones, from a given minute. What doesn't fit comes back in `left`.
export function fitBlocks(fixed, flex, from, limit) {
  const placed = [];
  const left = [];
  for (const b of flex.slice().sort((a, c) => toMin(a.start) - toMin(c.start))) {
    const len = Math.max(10, toMin(b.end) - toMin(b.start));
    let s = Math.max(from, toMin(b.start));
    for (;;) {
      const hit = [...fixed, ...placed].find((x) => s < toMin(x.end) && toMin(x.start) < s + len);
      if (!hit) break;
      s = toMin(hit.end);
    }
    if (s + len > limit) { left.push(b); continue; }
    placed.push({ ...b, start: hmOf(s), end: hmOf(s + len) });
  }
  return { placed, left };
}

// The old single goals box becomes a list, one goal per line (long-term unless it sits under a "short" heading).
export function goalsFromText(text, today) {
  let term = 'long';
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.replace(/^[\s\-*•\d.)]+/, '').trim();
    if (!line) continue;
    if (line.length < 30 && /^(short|long)[ -]?term/i.test(line)) { term = /^short/i.test(line) ? 'short' : 'long'; continue; }
    if (line.length > 2 && out.length < 10) out.push(newGoal(`g${out.length + 1}`, line, term, today));
  }
  return out;
}

// A goal task is finished when its block in a day is ticked (and open again if you untick it).
export function syncGoalTasks(tasks = [], days = {}) {
  const blocks = Object.values(days).flatMap((d) => (d.blocks || []).filter((b) => b.goalTaskId).map((b) => ({ ...b, date: d.date })));
  if (!blocks.length) return tasks;
  return tasks.map((t) => {
    const mine = blocks.filter((b) => b.goalTaskId === t.id);
    if (!mine.length) return t;
    if (t.perWeek) {
      const set = new Set(t.doneDates || []);
      for (const b of mine) { if (b.done) set.add(b.date); else if (t.doneBy !== `list:${b.date}`) set.delete(b.date); }
      return { ...t, doneDates: [...set].sort().slice(-60) };
    }
    const hit = mine.find((b) => b.done);
    if (hit) return { ...t, done: true, doneBy: t.doneBy || hit.id };
    if (t.done && mine.some((b) => b.id === t.doneBy)) return { ...t, done: false, doneBy: null };
    return t;
  });
}

// Which goal tasks fit this day best: short-term first, closest deadline first, one per goal before a second one.
export function nextGoalTasks(state, date, max = 2) {
  const onDay = new Set((state.days?.[date]?.blocks || []).map((b) => b.goalTaskId).filter(Boolean));
  const goals = (state.goals || []).filter((g) => !g.done)
    .sort((a, b) => (a.term === b.term ? 0 : a.term === 'short' ? -1 : 1) || String(a.due).localeCompare(String(b.due)));
  const lists = goals.map((g) => {
    const mine = (state.goalTasks || []).filter((t) => t.goalId === g.id);
    const step = mine.find((t) => !t.perWeek && !t.done); // steps go in order
    const repeats = mine.filter((t) => {
      if (!t.perWeek) return false;
      const recent = (t.doneDates || []).filter((d) => d <= date && daysBetween(d, date) < 7);
      const last = recent[recent.length - 1];
      return recent.length < t.perWeek && (!last || daysBetween(last, date) >= Math.max(1, Math.floor(7 / t.perWeek)));
    });
    return [step, ...repeats].filter((t) => t && !onDay.has(t.id)).map((t) => ({ ...t, goalText: g.text }));
  });
  const out = [];
  for (let i = 0; out.length < max && lists.some((l) => l[i]); i++) for (const l of lists) if (l[i] && out.length < max) out.push(l[i]);
  return out;
}

export const goalBlock = (t, id, from) => ({
  id, goalTaskId: t.id, title: t.text, detail: t.step || '', goal: (t.goalText || '').slice(0, 40), type: 'work', important: false, done: false, source: 'goal',
  start: hmOf(from), end: hmOf(from + Math.min(MAX_TASK, t.mins || 45)),
});

// Adds 1 or 2 goal tasks to a day, but only when the day still has room. Returns the new blocks.
export function addGoalBlocks(state, date, from, makeId, { limit = 21 * 60 } = {}) {
  const day = state.days[date];
  if (!day) return [];
  const real = day.blocks.filter((b) => !['review', 'meal', 'break'].includes(b.type) && !/wind down/i.test(b.title));
  const busy = real.reduce((x, b) => x + Math.max(0, toMin(b.end) - toMin(b.start)), 0);
  const have = day.blocks.filter((b) => b.goalTaskId).length;
  const want = (busy >= 360 ? 0 : busy >= 240 ? 1 : 2) - have;
  day.goalFilled = true;
  if (want <= 0) return [];
  const flex = nextGoalTasks(state, date, want).map((t) => goalBlock(t, makeId(), from));
  const { placed } = fitBlocks(day.blocks, flex, from, limit);
  day.blocks = [...day.blocks, ...placed].sort((a, b) => toMin(a.start) - toMin(b.start));
  return placed;
}
