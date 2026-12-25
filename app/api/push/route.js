import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState, loadTick } from '@/lib/store';
import { pushReady, sendPush } from '@/lib/push';
export const dynamic = 'force-dynamic';

// GET: the public key the phone needs to subscribe.
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const t = await loadTick();
  return Response.json({ ready: pushReady(), publicKey: process.env.VAPID_PUBLIC_KEY || '', devices: (state.push || []).length, last: t.last || 0, log: (t.log || []).slice(-40) });
}

// POST {subscription} saves this phone. {subscription, quiet:true} does the same without a test message (the app checks this each time you open it). POST {test:true} sends a test notification.
export async function POST(req) {
  if (!authed(req)) return deny();
  if (!pushReady()) return Response.json({ error: 'Notifications are not set up yet: add the VAPID keys in Vercel.' }, { status: 400 });
  const b = await body(req);
  const state = await loadState();
  if (b.subscription?.endpoint) {
    if (b.quiet && (state.push || []).some((s) => s.endpoint === b.subscription.endpoint)) return Response.json({ ok: true, same: true, devices: state.push.length });
    state.push = [b.subscription, ...(state.push || []).filter((s) => s.endpoint !== b.subscription.endpoint)].slice(0, 5);
  }
  if (b.quiet) { await saveState(state); return Response.json({ ok: true, added: true, devices: state.push.length }); }
  const sent = await sendPush(state, b.test || b.subscription
    ? { title: 'Coach', body: "Notifications are on. I'll nudge you when tasks start and while you focus.", tag: 'test' }
    : { title: 'Coach', body: 'Test' });
  await saveState(state);
  return Response.json({ ok: true, sent, devices: state.push.length });
}
