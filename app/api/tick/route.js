import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { now, toMin, materialize, focusMinutes, closeFocus, pickTask, nice12 } from '@/lib/coach';
import { sendPush, pushReady } from '@/lib/push';
export const dynamic = 'force-dynamic';

// Called every 5 minutes by a Supabase cron job. Sends the phone a push for anything due. No AI.
export async function GET(req) {
  if (!authed(req)) return deny();
  if (!pushReady()) return Response.json({ ok: false, reason: 'no VAPID keys' });
  const state = await loadState();
  if (!state.push?.length) return Response.json({ ok: true, sent: 0, reason: 'no phone subscribed' });
  const n = now();
  materialize(state, n.date);
  const day = state.days[n.date];
  const log = (state.pushLog = Object.fromEntries(Object.entries(state.pushLog || {}).filter(([k]) => k.slice(0, 10) >= prevDate(n.date))));
  const out = [];
  const once = (key, msg) => { const k = `${n.date}:${key}`; if (!log[k]) { log[k] = Date.now(); out.push({ tag: key, ...msg }); } };

  // 1. Focus session: 10-minute mark, then every 30 minutes; stop the clock at 3 hours.
  const f = day.focus;
  if (f) {
    const m = focusMinutes(f);
    if (m >= 180) {
      closeFocus(day);
      once(`fend:${f.startedAt}`, { title: 'Timer stopped at 3 hours', body: `${f.title}: 3 hours logged. Take a break. Tap Start for the next thing.` });
    } else if (m >= 30) {
      once(`f30:${f.startedAt}:${Math.floor(m / 30)}`, { title: `${m} min on ${f.title}`, body: 'Still going? Great. If you stopped, open Coach and tap Done for now so the minutes are logged.' });
    } else if (m >= 10) {
      once(`f10:${f.startedAt}`, { title: '10 minutes done ✓', body: `Keep going on ${f.title}. I'm counting. Tap Finished in Coach when you're done.` });
    }
  }

  // 2. A planned task is starting now (cron runs every 5 min, so look back 6).
  for (const b of day.blocks || []) {
    const s = toMin(b.start);
    if (!b.done && !b.skipped && s <= n.mins && n.mins - s < 6 && !(f && f.id === b.id)) {
      once(`start:${b.id}`, { title: `${b.important ? '★ ' : ''}Now: ${b.title}`, body: `${nice12(b.start)} – ${nice12(b.end)}. ${b.detail ? `Start with: ${b.detail}.` : 'Open Coach and tap Start. Just 10 minutes.'}` });
    }
    const e = toMin(b.end);
    if (b.important && !b.done && e <= n.mins && n.mins - e < 6) {
      once(`missed:${b.id}`, { title: `★ Missed must-do: ${b.title}`, body: 'Still do it today. Even 10 minutes counts.' });
    }
  }

  // 3. Urge check and end of a planned break.
  if (day.urgeUntil && day.urgeUntil <= Date.now() && Date.now() - day.urgeUntil < 30 * 60000) {
    once(`urge:${day.urgeUntil}`, { title: 'Urge check', body: '10 minutes are up. Still want it? Usually it has passed. Do something with your hands, or go outside.' });
  }
  if (day.breakUntil && day.breakUntil <= Date.now() && Date.now() - day.breakUntil < 30 * 60000) {
    const t = pickTask(state, n.date, n.mins);
    once(`break:${day.breakUntil}`, { title: "Break's over", body: t ? `Back to: ${t.title}. Ten minutes.` : 'Back to it. Open Coach and tap Start.' });
  }

  // 4. Nothing started by late morning.
  if (!(day.started > 0) && !f && n.mins >= 11 * 60 && n.mins < 11 * 60 + 30) {
    const t = pickTask(state, n.date, n.mins);
    once('nostart', { title: "Nothing started yet today", body: t ? `10 minutes on ${t.title}. Open Coach, tap Start.` : 'Open Coach and add one thing. Then start it.' });
  }

  let sent = 0;
  for (const m of out) sent += await sendPush(state, m);
  await saveState(state);
  return Response.json({ ok: true, sent, nudges: out.map((m) => m.title) });
}

function prevDate(d) { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); }
