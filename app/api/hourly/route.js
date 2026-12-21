import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { spokenNow, now, locate, isQuiet, materialize } from '@/lib/coach';
import { silence, synthesize } from '@/lib/tts';
export const dynamic = 'force-dynamic';

// For hourly Shortcut automations: ONE "Get Contents of URL" + "Play Sound", nothing else.
// Speaks only when there is a task on right now (or a focus session running).
// Otherwise (no plan, free slot, day finished, silent mode) it returns a moment of silence.
// Add &format=json to look at the text in a browser instead of hearing it.
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  if (materialize(state, n.date)) await saveState(state);
  const day = state.days[n.date];
  const { current } = locate(day, n.mins);
  const busy = !!day?.focus || !!(current && !current.done);
  const text = !isQuiet(state) && busy ? spokenNow(state) : '';

  if (new URL(req.url).searchParams.get('format') === 'json') {
    return Response.json({ speaks: !!text, say: text, quiet: isQuiet(state) ? 'yes' : 'no' });
  }
  if (!text) return new Response(silence(), { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' } });
  const out = await synthesize(text.slice(0, 1000), state.settings?.cloudVoice);
  if (out.error) {
    // Stay silent rather than break the automation; the task-start notification still arrives as text.
    return new Response(silence(), { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store', 'X-Coach-Error': out.error } });
  }
  return new Response(out.data, { headers: { 'Content-Type': out.type, 'Cache-Control': 'no-store' } });
}
