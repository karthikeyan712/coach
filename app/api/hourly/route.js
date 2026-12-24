import { authed, deny } from '@/lib/auth';
import { loadState, saveState, saveTts } from '@/lib/store';
import { PLAY, doneToday, playSay, tripMins } from '@/lib/approach';
import { spokenNow, spokenTime, now, locate, isQuiet, isAsleep, materialize, toMin, workDay, playNow } from '@/lib/coach';
import { silence, chime, synthesize, voiceMode, hourlyVoices, logHourly, recordTts, redact, resolveVoice, DEFAULT_VOICE } from '@/lib/tts';
import { sendPush, pushReady } from '@/lib/push';
export const dynamic = 'force-dynamic';

// What should the hourly check say right now? It makes no difference who made the task: you, the AI or your fixed routine.
//  - a task is on now, or a focus session is running -> the usual "right now" line
//  - a free moment, and the next task starts within the hour -> "free until 2:15, then ..."
//  - a free moment in the day, and something was missed -> that one, once more
//  - Play time or reading time is on -> your next approach, or "read"
//  - 6-11 PM, all tasks finished for the day, no review yet -> "day's done, do your review"
// Returns { text } or { why } it is quiet.
const quiet = (why) => ({ text: '', why });
const tell = (text) => (text ? { text } : quiet('Nothing to say'));
function hourlyText(state, n) {
  if (isAsleep(state)) return quiet('You tapped Going to sleep and had not opened Coach yet');
  if (isQuiet(state)) return quiet('Silent was on in the app');
  const trip = tripMins(state);
  if (trip >= 0 && trip < 60) return quiet('You had just sent lines and gone out'); // you're talking to someone: not a word
  const full = state.days[n.date], day = workDay(full), pb = playNow(full, n.mins);
  // Play mode: no task talk. Your approach at Play time and once more an hour later, then quiet: you may be talking to her.
  if (day?.fun?.on) {
    const p = (full.blocks || []).find((b) => b.routineId === PLAY && !b.skipped);
    return p && !p.done && !doneToday(state, n.date) && n.mins >= toMin(p.start) && n.mins < toMin(p.start) + 120 ? tell(playSay(state, n.date)) : quiet('Play mode was on');
  }
  if (pb && !(pb.routineId === PLAY && doneToday(state, n.date))) return tell(spokenNow(state));
  const { current, next, last } = locate(day, n.mins);
  if (day?.focus || (current && !current.done && !current.skipped)) return tell(spokenNow(state));
  if (n.mins < 21 * 60) {
    if (next && !next.skipped && toMin(next.start) - n.mins <= 60) return tell(spokenNow(state));
    const open = (day?.blocks || []).filter((b) => !b.done && !b.skipped && toMin(b.end) <= n.mins).sort((a, b) => !!b.important - !!a.important)[0];
    if (open && n.mins >= 9 * 60) return tell(`It's ${spokenTime(n.hm)}. Nothing planned right now, and ${open.title} is still open.${open.detail ? ` Start with: ${open.detail}.` : ''} Ten minutes on it?`);
    if (!(day?.started > 0) && !day?.blocks?.some((b) => b.done) && n.mins >= 15 * 60 && n.mins < 15 * 60 + 30) return tell("It's three o'clock and you haven't started anything today. Open Coach, tap Start, and do ten minutes. That's all.");
  }
  if ((day?.blocks || []).length && last && n.mins >= toMin(last.end) && n.mins >= 18 * 60 && n.mins < 23 * 60 && !day.review) return tell(spokenNow(state));
  return quiet(!day?.blocks?.length ? 'No tasks in your plan' : current ? 'You had already finished that task' : 'No task at that time');
}

// Remembers this check, so Settings can show when the voice spoke and why it was quiet.
async function remember(n, entry, used) {
  try { // reload right before saving so we don't overwrite anything changed meanwhile
    const fresh = await loadState();
    for (const u of used || []) recordTts(fresh, u);
    logHourly(fresh, { at: Date.now(), date: n.date, hm: n.hm, ...entry });
    await saveTts(fresh.tts);
  } catch (e) { console.error('RECORD FAILED', e); }
}

// For hourly Shortcut automations.
//  ?format=json -> { speaks, say, mode }  mode is "cloud" (play the natural voice), "device" (use Speak Text / Zoe) or "none" (nothing to say)
//  no format    -> the spoken audio itself (or a moment of silence), for Play Sound
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  if (materialize(state, n.date)) await saveState(state);
  const { text, why } = hourlyText(state, n);
  const mode = text ? voiceMode(state) : 'none';
  const q = new URL(req.url).searchParams;

  if (q.get('log') === '1') { // for Settings: nothing is spoken or counted
    const t = state.tts || {};
    return Response.json({ log: t.log || [], now: { date: n.date, hm: n.hm }, next: text, why: why || '', voice: !hourlyVoices(state, 'x').length ? 'none' : mode === 'device' || voiceMode(state) === 'device' ? 'light' : 'good' });
  }

  if (q.get('format') === 'json') {
    await remember(n, text ? { say: text.slice(0, 160), by: mode } : { why });
    return Response.json({ speaks: !!text, say: text, mode, quiet: isQuiet(state) ? 'yes' : 'no' });
  }
  if (q.get('debug') === '1') { // shows what the voice call did, as text
    const spoken = redact(text || 'Debug test line. If you can hear this, the voice works.', state.profile).slice(0, 300);
    if (mode === 'device') return Response.json({ mode, note: 'Cloud voice is paused; the shortcut would use Zoe', downUntil: state.tts?.downUntil || null, chars: state.tts?.chars || 0 });
    const out = await synthesize(spoken, resolveVoice(state, state.settings?.cloudVoice));
    const bytes = out.data ? (out.data.byteLength ?? out.data.length ?? 0) : 0;
    try { const fresh = await loadState(); recordTts(fresh, out.error ? { status: out.status } : { chars: spoken.length, voice: resolveVoice(state, state.settings?.cloudVoice) }); await saveTts(fresh.tts); } catch {}
    return Response.json({ mode, spoken, ok: !out.error, error: out.error || null, status: out.status || null, contentType: out.type || null, bytes });
  }
  const wav = (data, err) => new Response(data, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store', ...(err ? { 'X-Coach-Error': err } : {}) } });
  if (!text) { await remember(n, { why }); return wav(silence()); }

  // The cloud voice never gets your name or mission (see redact). Zoe, on the phone, keeps the real text.
  const spoken = redact(text, state.profile).slice(0, 1000);
  const used = [];
  let error = 'The free voice allowance was used up';
  for (const voice of hourlyVoices(state, resolveVoice(state, state.settings?.cloudVoice) || DEFAULT_VOICE)) {
    const out = await synthesize(spoken, voice);
    used.push(out.error ? { status: out.status } : { chars: spoken.length, voice });
    if (!out.error) {
      await remember(n, { say: text.slice(0, 160), by: voice.startsWith('melo') ? 'light' : 'cloud' }, used);
      return new Response(out.data, { headers: { 'Content-Type': out.type, 'Cache-Control': 'no-store' } });
    }
    error = out.error;
    if (out.status === 429 || out.status === 401) break; // the other voice would fail too
  }
  // No voice at all: two bells, and the words as a notification. Never plain silence when something is due.
  if (pushReady() && state.push?.length) await sendPush(state, { title: 'Coach', body: text.slice(0, 220), tag: 'hourly' }).catch(() => 0);
  await remember(n, { say: text.slice(0, 160), by: 'bell', why: error }, used);
  return wav(chime(), error);
}
