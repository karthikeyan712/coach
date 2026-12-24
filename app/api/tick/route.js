import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { stepOf, funProgress, funLine } from '@/lib/play';
import { PLAY, TRIP, isPlayBlock, doneToday, playPush, tripMins, linePush } from '@/lib/approach';
import { styleLine } from '@/lib/styles';
import { styleKey, isAsleep, now, toMin, materialize, closeFocus, pickTask, nice12 } from '@/lib/coach';
import { MAX_TASK } from '@/lib/goals';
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
  const f0 = day.focus;
  const out = [];
  const once = (key, msg) => { const k = `${n.date}:${key}`; if (!log[k]) { log[k] = Date.now(); out.push({ tag: key, ...msg }); } };

  const style = styleKey(state.profile);

  // 0. Asleep: nothing at all, not even must-dos, until you open the app.
  if (isAsleep(state)) return Response.json({ ok: true, sent: 0, asleep: true });

  // 1. Focus session: no interruptions. The timer stops by itself after 1 hour.
  const f = day.focus;
  if (f && Date.now() - f.startedAt >= MAX_TASK * 60000) {
    closeFocus(day);
    once(`fend:${f.startedAt}`, { title: '1 hour done ✓ Timer stopped', body: `${f.title}: 1 hour logged. Finished it? Tick it off in Coach. Then take a break.` });
  }

  // You're out: the lock screen holds one line and nothing else. The second line comes once, then "how did it go?".
  const trip = tripMins(state);
  if (trip >= 0 && trip < TRIP.ask) {
    if (trip >= TRIP.next && trip < 15 && state.out.next) once(`line2:${state.out.at}`, { ...linePush(state.out.next), tag: 'line', url: '/?tab=play&open=approach', urgent: true });
    return finish();
  }
  if (trip >= TRIP.ask && trip < 60) once(`after:${state.out.at}`, { title: 'How did it go?', body: 'One minute, while you still remember it.', tag: 'line', url: '/?tab=play&open=after' });

  // Work done: time for fun. Said once a day.
  const prog = funProgress(day);
  if (prog.earned && !day.fun?.told && !day.focus && n.mins >= 12 * 60) once('fun', { title: 'You earned it 🎉 Time for fun', body: funLine(style, prog), url: '/?tab=play' });
  const playing = !!day.fun?.on; // Play mode: task banners are off

  // 2. A planned task is starting now (cron runs every 5 min, so look back 6).
  for (const b of playing ? [] : (day.blocks || []).filter((x) => !isPlayBlock(x))) {
    const s = toMin(b.start);
    if (!b.done && !b.skipped && s <= n.mins && n.mins - s < 6 && !(f && f.id === b.id)) {
      once(`start:${b.id}`, { title: `${b.important ? '★ ' : ''}Now: ${b.title}`, body: `${nice12(b.start)} – ${nice12(b.end)}. ${b.detail ? `Start with: ${b.detail}.` : styleLine(style, 'push')}` });
    }
    const e = toMin(b.end);
    if (b.important && !b.done && e <= n.mins && n.mins - e < 6) {
      once(`missed:${b.id}`, { title: `★ Missed must-do: ${b.title}`, body: 'Still do it today. Even 10 minutes counts.' });
    }
  }

  // 2b. Play time and reading time: these come in Play mode too.
  for (const b of f ? [] : (day.blocks || []).filter((x) => isPlayBlock(x) && !x.done && !x.skipped)) {
    const at = (m) => n.mins >= m && n.mins - m < 6;
    if (b.routineId === PLAY) {
      if (doneToday(state, n.date) || trip >= 0) continue; // done, or already out
      if (at(toMin(b.start))) once('play', { ...playPush(state), url: '/?tab=play&open=approach' });
      if (at(toMin(b.end))) once('play2', { title: 'Not yet? Ten minutes is enough', body: 'Shoes on, one hello, back home. Tap for your line.', url: '/?tab=play&open=approach' });
    } else if (at(toMin(b.start))) once('read', { title: 'Read for tomorrow, 5 minutes', body: 'So you know what to say on your next approach.', url: '/?tab=play&open=read' });
  }

  // 3. Urge check and end of a planned break.
  if (day.urgeUntil && day.urgeUntil <= Date.now() && Date.now() - day.urgeUntil < 30 * 60000) {
    once(`urge:${day.urgeUntil}`, { title: 'Urge check', body: '10 minutes are up. Still want it? Usually it has passed. Do something with your hands, or go outside.' });
  }
  if (day.breakUntil && day.breakUntil <= Date.now() && Date.now() - day.breakUntil < 30 * 60000) {
    const t = pickTask(state, n.date, n.mins);
    once(`break:${day.breakUntil}`, { title: "Break's over", body: t ? `Back to: ${t.title}. Ten minutes.` : 'Back to it. Open Coach and tap Start.' });
  }

  // 4. Nothing started: 11 AM, or 90 minutes after you woke up if that's later.
  const nudge = Math.max(11 * 60, day.wokeAt ? toMin(day.wokeAt) + 90 : 0);
  if (!playing && !(day.started > 0) && !day.blocks.some((b) => b.done) && !f && n.mins >= nudge && n.mins < nudge + 30) {
    const t = pickTask(state, n.date, n.mins);
    once('nostart', { title: 'Nothing started yet today', body: t ? `10 minutes on ${t.title}. Open Coach, tap Start.` : 'Open Coach and add one thing. Then start it.' });
  }

  // 5. A chapter's practice: only if you set a reminder for it. Then one "did you do it?".
  const step = stepOf(state);
  const d = day.dare || {};
  const url = '/?tab=play';
  if (d.goAt) {
    const since = Date.now() - d.goAt;
    if (since >= 20 * 60000 && since < 60 * 60000) once(`cgo:${d.goAt}`, { title: 'So? How did it go?', body: 'Did it or froze, both are fine. Tap to log it.', url });
  } else if (!d.done && d.at) {
    const at = toMin(d.at);
    if (n.mins >= at && n.mins - at < 30) once(`dare:${at}`, step.private ? { title: 'Your next step is ready', body: styleLine(style, 'courage'), url } : { title: `Dare time: ${step.text}`, body: step.say ? `Say: ${step.say}` : styleLine(style, 'courage'), url });
  }

  // 6. Mystery Saturday.
  if (new Date(`${n.date}T12:00:00Z`).getUTCDay() === 6 && state.mystery?.date !== n.date && n.mins >= 16 * 60 + 30 && n.mins < 17 * 60) once('mystery', { title: '✉️ Mystery Saturday', body: 'Your first envelope is ready. Open it when you can leave in an hour.', url });
  return finish();

  async function finish() {
    if (!out.length) return Response.json({ ok: true, sent: 0, nudges: [] }); // nothing changed, nothing to save
    let sent = 0;
    for (const m of out) sent += await sendPush(state, m);
    // Load again before saving, so a plan or a tick you made meanwhile isn't overwritten.
    const fresh = await loadState();
    fresh.pushLog = log;
    fresh.push = state.push;
    if (out.some((m) => m.tag === 'fun') && fresh.days[n.date]) fresh.days[n.date].fun = { ...(fresh.days[n.date].fun || {}), pushed: true };
    if (f0 && !day.focus && fresh.days[n.date]?.focus?.startedAt === f0.startedAt) closeFocus(fresh.days[n.date]);
    await saveState(fresh);
    return Response.json({ ok: true, sent, nudges: out.map((m) => m.title) });
  }
}

function prevDate(d) { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); }
