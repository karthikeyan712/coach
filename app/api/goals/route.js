import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { gemini } from '@/lib/gemini';
import { now, addDays, materialize, toMin, usualHours, uid } from '@/lib/coach';
import { addGoalBlocks, MAX_TASK, TERMS } from '@/lib/goals';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// POST { ids: [goalId] }: the AI breaks those goals into step-by-step tasks. Only runs when you tap the button.
// Sent to Gemini: the text of those goals, days left, and their finished steps. Nothing else.
export async function POST(req) {
  if (!authed(req)) return deny();
  const { ids = [] } = await body(req);
  const state = await loadState();
  const n = now();
  const goals = (state.goals || []).filter((g) => ids.includes(g.id) && !g.done).slice(0, 6);
  if (!goals.length) return Response.json({ error: 'Add a goal first.' }, { status: 400 });
  const list = goals.map((g, i) => {
    const left = Math.max(3, Math.round((new Date(g.due) - new Date(n.date)) / 86400000));
    const done = (state.goalTasks || []).filter((t) => t.goalId === g.id && t.done).map((t) => t.text);
    return `${i + 1}. "${g.text}" (${TERMS[g.term]?.name || 'Long-term'}, ${left} days left)${done.length ? ` Already finished: ${done.join('; ')}` : ''}`;
  }).join('\n');
  try {
    const out = await gemini(`Break each goal into step-by-step tasks for one person who works alone from home and tends to plan a lot and delay starting.
Goals:
${list}

Rules:
- 4 to 7 tasks per goal, in the order he should do them. Together they should realistically reach the goal, or clearly get close, in the days left.
- Never write a task that is just the goal again ("launch the app"). Each task is one sitting with a visible result.
- The first task must be very easy, 15-25 minutes.
- "mins": 15 to ${MAX_TASK}. Never more than ${MAX_TASK}; split bigger work into several tasks.
- "perWeek": 0 for a task done once. For habits that must repeat (posting, practice, outreach, workouts) use 1-7 times a week. At most 2 repeating tasks per goal.
- "first": the tiny first physical action, under 12 words.
- "title": under 9 words, starts with a verb, plain English, no numbering.
- Do not repeat steps he already finished.

Return JSON only: {"goals":[{"n":1,"tasks":[{"title":string,"first":string,"mins":number,"perWeek":number}]}]}`, { json: true, timeoutMs: 28000, tier: 'smart' });
    const made = {};
    for (const g of Array.isArray(out.goals) ? out.goals : []) {
      const goal = goals[+g.n - 1];
      const tasks = (Array.isArray(g.tasks) ? g.tasks : []).filter((t) => t?.title).slice(0, 8).map((t) => ({
        id: uid(), goalId: goal?.id, text: String(t.title).trim(), step: String(t.first || '').trim(),
        mins: Math.min(MAX_TASK, Math.max(10, Math.round(+t.mins || 45))), perWeek: Math.min(7, Math.max(0, Math.round(+t.perWeek || 0))), done: false, doneDates: [],
      }));
      if (goal && tasks.length) made[goal.id] = tasks;
    }
    if (!Object.keys(made).length) throw new Error('The AI sent nothing back. Try once more.');
    const fresh = await loadState();
    const old = fresh.goalTasks || [];
    const dropped = new Set(old.filter((t) => made[t.goalId] && !t.done).map((t) => t.id));
    fresh.goalTasks = [...old.filter((t) => !dropped.has(t.id)), ...Object.values(made).flat()];
    // Put the first ones into today (if there is still time) and tomorrow.
    const tomorrow = addDays(n.date, 1);
    let added = 0;
    for (const date of [n.date, tomorrow]) {
      materialize(fresh, date);
      const day = fresh.days[date];
      day.blocks = day.blocks.filter((b) => b.done || !dropped.has(b.goalTaskId));
      if (date === n.date && n.mins < 19 * 60) added += addGoalBlocks(fresh, date, n.mins + 15, uid).length;
      if (date === tomorrow && day.planned) added += addGoalBlocks(fresh, date, toMin(usualHours(fresh).wake) + 60, uid).length;
    }
    await saveState(fresh);
    return Response.json({ ok: true, tasks: Object.values(made).flat().length, added });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 502 });
  }
}
