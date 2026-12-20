import { authed, deny } from '@/lib/auth';
import { loadState } from '@/lib/store';
import { spokenNow, now, locate } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// Hourly Shortcut: what should I be doing right now?
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  const { current } = locate(state.days[n.date], n.mins);
  return Response.json({ say: spokenNow(state), quiet: state.settings.quiet ? 'yes' : 'no', title: current?.title || 'Coach' });
}
