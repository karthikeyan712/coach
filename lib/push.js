import webpush from 'web-push';

// Web Push (like Will You): needs VAPID keys in Vercel env. Subscriptions live in state.push.
export const pushReady = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

export async function sendPush(state, { title, body, tag, url = '/', urgent }) {
  if (!pushReady() || !state.push?.length) return 0;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:coach@example.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const payload = JSON.stringify({ title, body, tag, url });
  let sent = 0;
  const keep = [];
  for (const sub of state.push) {
    try { await webpush.sendNotification(sub, payload, { TTL: urgent ? 240 : 600, ...(urgent ? { urgency: 'high' } : {}) }); sent++; keep.push(sub); }
    catch (e) { if (e.statusCode !== 404 && e.statusCode !== 410) keep.push(sub); } // 404/410 = phone unsubscribed
  }
  state.push = keep;
  return sent;
}
