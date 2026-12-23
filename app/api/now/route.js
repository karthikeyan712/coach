import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { spokenNow, now, locate, isQuiet, isAsleep, materialize } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// Hourly Shortcut: what should I be doing right now? Says nothing while silent mode is on.
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  if (materialize(state, n.date)) await saveState(state);
  const { current } = locate(state.days[n.date], n.mins);
  const quiet = isQuiet(state);
  const text = spokenNow(state);
  // `note` always has the text, so a Shortcut can show it as a notification even in silent mode.
  return Response.json({ say: quiet ? '' : text, note: isAsleep(state) ? '' : text, quiet: quiet ? 'yes' : 'no', title: current?.title || 'Coach' });
}
