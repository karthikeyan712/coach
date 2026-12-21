import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { pushReady, sendPush } from '@/lib/push';
export const dynamic = 'force-dynamic';

// GET: the public key the phone needs to subscribe.
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  return Response.json({ ready: pushReady(), publicKey: process.env.VAPID_PUBLIC_KEY || '', devices: (state.push || []).length });
}

// POST {subscription} saves this phone. POST {test:true} sends a test notification.
export async function POST(req) {
  if (!authed(req)) return deny();
  if (!pushReady()) return Response.json({ error: 'Notifications are not set up yet: add the VAPID keys in Vercel.' }, { status: 400 });
  const b = await body(req);
  const state = await loadState();
  if (b.subscription?.endpoint) {
    state.push = [b.subscription, ...(state.push || []).filter((s) => s.endpoint !== b.subscription.endpoint)].slice(0, 5);
  }
  const sent = await sendPush(state, b.test || b.subscription
    ? { title: 'Coach', body: "Notifications are on. I'll nudge you when tasks start and while you focus.", tag: 'test' }
    : { title: 'Coach', body: 'Test' });
  await saveState(state);
  return Response.json({ ok: true, sent, devices: state.push.length });
}
