import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, rescueLine, pickTask, isQuiet, materialize, RESCUE } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// "I'm distracted": logs the slip (kind + time) and answers with a fixed reset. No AI, so nothing private leaves the database.
async function handle(req) {
  if (!authed(req)) return deny();
  const b = await body(req);
  const q = new URL(req.url).searchParams.get('kind');
  const kind = RESCUE[b.kind || q] ? (b.kind || q) : 'other';
  const state = await loadState();
  const n = now();
  materialize(state, n.date);
  const day = state.days[n.date];
  day.distractions = (day.distractions || 0) + 1;
  day.slips = [...(day.slips || []), { kind, hm: n.hm }].slice(-30);
  const task = pickTask(state, n.date, n.mins);
  await saveState(state);
  const text = rescueLine(state, kind, task?.title);
  return Response.json({ say: isQuiet(state) ? '' : text, note: text, task, quiet: isQuiet(state) ? 'yes' : 'no' });
}
export const GET = handle;
export const POST = handle;
