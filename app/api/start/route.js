import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, pickTask, findTask, materialize, isQuiet, spokenTime } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// "Hey Siri, Start": picks ONE task (or the one you tapped: {src, id}) and starts a 10-minute focus. No AI.
async function handle(req) {
  if (!authed(req)) return deny();
  const b = await body(req);
  const mins = Math.min(90, Math.max(5, +b.mins || 10));
  const state = await loadState();
  const n = now();
  materialize(state, n.date);
  const day = state.days[n.date];
  const task = (b.id && findTask(state, n.date, b.src, b.id)) || pickTask(state, n.date, n.mins);
  if (!task) {
    await saveState(state);
    return Response.json({ say: "Nothing on your list. Open Coach and add one thing you've been putting off. Then start it.", focus: null, quiet: isQuiet(state) ? 'yes' : 'no' });
  }
  const endsAt = Date.now() + mins * 60000;
  day.focus = { ...task, startedAt: Date.now(), endsAt, mins };
  day.started = (day.started || 0) + 1;
  await saveState(state);
  const until = spokenTime(now(new Date(endsAt)).hm);
  return Response.json({
    say: `${mins} minutes on ${task.title}, until ${until}.${task.detail ? ` Start with: ${task.detail}.` : ''} Phone face down. Go.`,
    focus: day.focus,
    quiet: isQuiet(state) ? 'yes' : 'no',
  });
}
export const GET = handle;
export const POST = handle;
