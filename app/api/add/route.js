import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { uid, isQuiet } from '@/lib/coach';
export const dynamic = 'force-dynamic';

// "Hey Siri, Add Task": POST {text} or GET ?text=
async function handle(req) {
  if (!authed(req)) return deny();
  const b = await body(req);
  const text = (b.text || new URL(req.url).searchParams.get('text') || '').trim();
  if (!text) return Response.json({ say: 'I did not catch the task. Try again.' });
  const state = await loadState();
  state.inbox.push({ id: uid(), text, done: false, created: Date.now() });
  await saveState(state);
  return Response.json({ say: `Added: ${text}. I'll fit it into your plan.`, quiet: isQuiet(state) ? 'yes' : 'no' });
}
export const GET = handle;
export const POST = handle;
