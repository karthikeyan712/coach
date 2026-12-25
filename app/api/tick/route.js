import { authed, deny } from '@/lib/auth';
import { loadState, saveState, loadTick, saveTick } from '@/lib/store';
import { funProgress, funLine } from '@/lib/play';
import { PLAY, TRIP, isPlayBlock, doneToday, playPush, tripMins } from '@/lib/approach';
import { styleLine, hostOf } from '@/lib/styles';
import { sceneOf } from '@/lib/spark';
import { styleKey, isAsleep, now, toMin, materialize, closeFocus, pickTask, nice12 } from '@/lib/coach';
import { MAX_TASK } from '@/lib/goals';
import { sendPush, pushReady } from '@/lib/push';
export const dynamic = 'force-dynamic';

// Called every 5 minutes by a Supabase cron job. Sends the phone a push for anything due. No AI.
export async function GET(req) {
  if (!authed(req)) return deny();
  if (!pushReady()) return Response.json({ ok: false, reason: 'no VAPID keys' });
  const state = await loadState();
  const n = now();
  const book = await loadTick(), was = book.log || []; // what was sent or held back, shown in Settings → Notifications
  book.last = Date.now();
  const note = (key, e) => { const id = `${n.date}:${key}`; if (!was.some((x) => x.id === id && x.why === e.why)) was.push({ id, hm: n.hm, date: n.date, at: Date.now(), ...e }); };
  const close = async (r) => { book.log = was.slice(-80); await saveTick(book); return Response.json({ ok: true, ...r }); };
  materialize(state, n.date);
  const day = state.days[n.date];
  const log = (state.pushLog = Object.fromEntries(Object.entries(state.pushLog || {}).filter(([k]) => k.slice(0, 10) >= prevDate(n.date))));
  const f0 = day.focus;
  const out = [];
  const once = (key, msg) => { const k = `${n.date}:${key}`; if (!log[k]) { log[k] = Date.now(); out.push({ tag: key, k, ...msg }); } };

  const style = styleKey(state.profile);

  // 0. Asleep: nothing at all until you open the app. Only after 9 hours: one single hello, or the whole day would stay silent.
  if (isAsleep(state)) {
    if (Date.now() - state.sleeping.at >= 9 * 3600000) once(`wake:${state.sleeping.at}`, { title: 'Zoya: are you up?', body: 'Open Coach once, then your task reminders start again.' });
    for (const b of (day.blocks || []).filter((x) => !x.done && toMin(x.start) <= n.mins && n.mins < toMin(x.end))) note(`hold:${b.id}`, { title: b.title, why: 'Sleep was still on. Open the app after waking up' });
    return finish();
  }

  // 1. Focus session: no interruptions. The timer stops by itself after 1 hour.
  const f = day.focus;
  if (f && Date.now() - f.startedAt >= MAX_TASK * 60000) {
    closeFocus(day);
    once(`fend:${f.startedAt}`, { title: '1 hour done ✓ Timer stopped', body: `${f.title}: 1 hour logged. Finished it? Tick it off in Coach. Then take a break.` });
  }

  // You just sent yourself lines and went out: nothing else on the lock screen for 25 minutes.
  const trip = tripMins(state);
  if (trip >= 0 && trip < TRIP.quiet) return finish();

  // Work done: time for fun. Said once a day.
  const prog = funProgress(day);
  if (prog.earned && !day.fun?.told && !day.focus && n.mins >= 12 * 60) once('fun', { title: 'Maya: you earned your fun', body: funLine(style, prog), url: '/?tab=play' });
  const playing = !!day.fun?.on; // Play mode: task banners are off

  // 2. A planned task is starting. The check should run every 5 minutes, but it can be late: look back 25, as long as the task is still on.
  const boss = hostOf(style).name;
  for (const b of (day.blocks || []).filter((x) => !isPlayBlock(x))) {
    const s = toMin(b.start), e = toMin(b.end), late = n.mins - s;
    if (playing) { if (!b.done && !b.skipped && late >= 0 && n.mins < e) note(`hold:${b.id}`, { title: b.title, why: 'Play mode was on' }); continue; }
    if (!b.done && !b.skipped && late >= 0 && n.mins < e) {
      if (f && f.id === b.id) continue; // already on it
      const begun = (day.sessions || []).some((x) => x.title === b.title && x.at >= Date.now() - (late + 15) * 60000);
      if (late < 25) once(`start:${b.id}`, { title: `${b.important ? '★ ' : ''}Now: ${b.title}`, body: `${nice12(b.start)} – ${nice12(b.end)}. ${b.detail ? `Start with: ${b.detail}.` : styleLine(style, 'push')}` });
      // Not started after a quarter of an hour: one more push, then she leaves you alone.
      if (late >= 15 && late < 45 && !begun && log[`${n.date}:start:${b.id}`] && Date.now() - log[`${n.date}:start:${b.id}`] >= 9 * 60000) once(`late:${b.id}`, { title: `${boss}: ${b.title} is waiting`, body: `${styleLine(style, 'push')} Ten minutes is enough. Tap, then Start.` });
    }
    if (b.important && !b.done && e <= n.mins && n.mins - e < 25) {
      once(`missed:${b.id}`, { title: 'Tara: you missed a must-do', body: `${b.title}. Still do it today. Even 10 minutes counts.` });
    }
  }

  // 2b. Play time and reading time: these come in Play mode too.
  for (const b of f ? [] : (day.blocks || []).filter((x) => isPlayBlock(x) && !x.done && !x.skipped)) {
    const at = (m) => n.mins >= m && n.mins - m < 25;
    if (b.routineId === PLAY) {
      if (doneToday(state, n.date) || trip >= 0 || day.go?.at) continue; // done, already out, or you picked your own time
      if (at(toMin(b.start))) once('play', { ...playPush(state), url: '/?tab=play&open=approach' });
      if (at(toMin(b.end))) once('play2', { title: 'Zoya: you left me waiting', body: 'It still counts. Shoes on, one hello, back home. Tap for your line.', url: '/?tab=play&open=approach' });
    } else if (at(toMin(b.start))) once('read', { title: 'Zoya: read with me, 5 min', body: 'So you know what to say on your next approach.', url: '/?tab=play&open=read' });
  }

  // 2c. You said when and where you will go. She holds you to it.
  const go = day.go;
  if (go?.at && !go.done && !f && !doneToday(state, n.date)) {
    const m = toMin(go.at), where = sceneOf(go.place).name, url = '/?tab=play&open=spark', near = (x, w) => n.mins >= x && n.mins - x < w;
    if (near(m - 20, 15)) once(`go1:${go.at}`, { title: 'Maya: shoes on', body: `${where} at ${nice12(go.at)}. Quick look in the mirror, then out.`, url });
    if (near(m, 25)) once(`go2:${go.at}`, { title: 'Maya: leave now', body: 'Phone, keys, earphones. Do not sit down again.', url });
    if (near(m + 60, 40)) once(`go3:${go.at}`, { title: 'Zoya: did you go?', body: 'Tell me. If not, there is a five minute version.', url });
  }

  // 3. Urge check and end of a planned break.
  if (day.urgeUntil && day.urgeUntil <= Date.now() && Date.now() - day.urgeUntil < 30 * 60000) {
    once(`urge:${day.urgeUntil}`, { title: 'Zoya: how is it now?', body: '10 minutes are up. Still want it? Usually it has passed. Do something with your hands, or go outside.' });
  }
  if (day.breakUntil && day.breakUntil <= Date.now() && Date.now() - day.breakUntil < 30 * 60000) {
    const t = pickTask(state, n.date, n.mins);
    once(`break:${day.breakUntil}`, { title: "Rhea: break's over!", body: t ? `Back to: ${t.title}. Ten minutes.` : 'Back to it. Open Coach and tap Start.' });
  }

  // 4. Nothing started: 11 AM, or 90 minutes after you woke up if that's later.
  const nudge = Math.max(11 * 60, day.wokeAt ? toMin(day.wokeAt) + 90 : 0);
  if (!playing && !(day.started > 0) && !day.blocks.some((b) => b.done) && !f && n.mins >= nudge && n.mins < nudge + 30) {
    const t = pickTask(state, n.date, n.mins);
    once('nostart', { title: 'Tara: nothing started yet?', body: t ? `10 minutes on ${t.title}. Open Coach, tap Start.` : 'Open Coach and add one thing. Then start it.' });
  }

  // 6. Mystery Saturday.
  if (new Date(`${n.date}T12:00:00Z`).getUTCDay() === 6 && state.mystery?.date !== n.date && n.mins >= 16 * 60 + 30 && n.mins < 17 * 60) once('mystery', { title: '✉️ Mystery Saturday', body: 'Your first envelope is ready. Open it when you can leave in an hour.', url: '/?tab=play' });
  return finish();

  async function finish() {
    if (!out.length) return close({ sent: 0, nudges: [] }); // nothing changed, nothing to save
    let sent = 0;
    for (const { k, ...m } of out) {
      const had = state.push?.length, ok = await sendPush(state, m);
      if (!ok) delete log[k]; // it did not go out: try again at the next check
      note(m.tag, ok ? { title: m.title, ok: true } : { title: m.title, why: had ? 'Apple did not take it. Trying again' : 'No phone is connected. Open the app to connect it' });
      sent += ok;
    }
    // Load again before saving, so a plan or a tick you made meanwhile isn't overwritten.
    const fresh = await loadState();
    fresh.pushLog = log;
    fresh.push = state.push;
    if (out.some((m) => m.tag === 'fun') && fresh.days[n.date]) fresh.days[n.date].fun = { ...(fresh.days[n.date].fun || {}), pushed: true };
    if (f0 && !day.focus && fresh.days[n.date]?.focus?.startedAt === f0.startedAt) closeFocus(fresh.days[n.date]);
    await saveState(fresh);
    return close({ sent, nudges: out.map((m) => m.title) });
  }
}

function prevDate(d) { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); }
