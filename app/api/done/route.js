import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, locate, spokenTime } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// "Hey Siri, Done": marks the current block done and says what's next.
async function handle(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  const day = state.days[n.date];
  const { current, next } = locate(day, n.mins);
  if (!current || current.done) {
    return Response.json({ say: next ? `Nothing running right now. Next is ${next.title} at ${spokenTime(next.start)}.` : 'Nothing left on today\'s plan.', quiet: state.settings.quiet ? 'yes' : 'no' });
  }
  current.done = true;
  await saveState(state);
  const left = day.blocks.filter((b) => !b.done).length;
  return Response.json({
    say: `Done: ${current.title}. That's a rep.${next ? ` Next at ${spokenTime(next.start)}: ${next.title}.` : ''} ${left} blocks left today.`,
    quiet: state.settings.quiet ? 'yes' : 'no',
  });
}
export const GET = handle;
export const POST = handle;
