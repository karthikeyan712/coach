import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, rescue, isQuiet } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// "Hey Siri, I'm distracted": pulls you out of the loop.
async function handle(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  const say = await rescue(state);
  if (state.days[n.date]) {
    state.days[n.date].distractions = (state.days[n.date].distractions || 0) + 1;
    await saveState(state);
  }
  return Response.json({ say, quiet: isQuiet(state) ? 'yes' : 'no' });
}
export const GET = handle;
export const POST = handle;
