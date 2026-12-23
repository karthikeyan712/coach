import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { styleLine } from '@/lib/styles';
import { styleKey, now, pickTask, findTask, materialize, isQuiet, closeFocus } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// "Hey Siri, Start": picks ONE task (or the one you tapped: {src, id}) and starts a 10-minute focus. No AI.
async function handle(req) {
  if (!authed(req)) return deny();
  const b = await body(req);
  const mins = Math.min(60, Math.max(5, +b.mins || 10));
  const state = await loadState();
  const n = now();
  materialize(state, n.date);
  const day = state.days[n.date];
  const task = (b.id && findTask(state, n.date, b.src, b.id)) || pickTask(state, n.date, n.mins);
  if (!task) {
    await saveState(state);
    const say = "Nothing on your list. Open Coach and add one thing you've been putting off. Then start it.";
    return Response.json({ say: isQuiet(state) ? '' : say, note: say, focus: null, quiet: isQuiet(state) ? 'yes' : 'no' });
  }
  closeFocus(day); // a running session ends (and is counted) when a new one starts
  const endsAt = Date.now() + mins * 60000;
  day.focus = { ...task, startedAt: Date.now(), endsAt, mins };
  day.started = (day.started || 0) + 1;
  await saveState(state);
  const say = `${styleLine(styleKey(state.profile), 'start', { t: task.title })}${task.detail ? ` Start with: ${task.detail}.` : ''}`;
  return Response.json({ say: isQuiet(state) ? '' : say, note: say, focus: day.focus, quiet: isQuiet(state) ? 'yes' : 'no' });
}
export const GET = handle;
export const POST = handle;
