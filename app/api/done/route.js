import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { styleLine } from '@/lib/styles';
import { styleKey, now, locate, spokenTime, isQuiet, closeFocus, materialize } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// "Hey Siri, Done": marks the current block done and says what's next.
async function handle(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  materialize(state, n.date);
  const day = state.days[n.date];
  const q = isQuiet(state);
  const reply = (say) => Response.json({ say: q ? '' : say, note: say, quiet: q ? 'yes' : 'no' });
  // A running focus session is what "done" means first: log its minutes and mark its task done.
  const f = day.focus;
  if (f) {
    const mins = closeFocus(day);
    if (f.src === 'inbox') { const t = state.inbox.find((x) => x.id === f.id); if (t) t.done = true; day.extraDone = (day.extraDone || 0) + 1; }
    else { const b = day.blocks.find((x) => x.id === f.id); if (b) b.done = true; }
    await saveState(state);
    return reply(`Done: ${f.title}. ${mins} minutes of real work. ${styleLine(styleKey(state.profile), 'done')} ${day.focusMins} minutes today.`);
  }
  const { current, next } = locate(day, n.mins);
  if (!current || current.done) {
    return reply(next ? `Nothing running right now. Next is ${next.title} at ${spokenTime(next.start)}.` : "Nothing left on today's plan.");
  }
  current.done = true;
  await saveState(state);
  const left = day.blocks.filter((b) => !b.done).length;
  return reply(`Done: ${current.title}. ${styleLine(styleKey(state.profile), 'done')}${next ? ` Next at ${spokenTime(next.start)}: ${next.title}.` : ''} ${left} blocks left today.`);
}
export const GET = handle;
export const POST = handle;
