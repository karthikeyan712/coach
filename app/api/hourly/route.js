import { authed, deny } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { stepOf } from '@/lib/play';
import { styleLine } from '@/lib/styles';
import { styleKey, spokenNow, now, locate, isQuiet, materialize, toMin } from '@/lib/coach';
import { silence, synthesize, voiceMode, recordTts, redact, resolveVoice } from '@/lib/tts';
export const dynamic = 'force-dynamic';

// What should the hourly check say right now? Empty text = stay silent.
//  - a task is on now, or a focus session is running -> the usual "right now" line
//  - 3:00-3:30 PM and nothing started today -> a nudge to start
//  - 5:00-5:30 PM and today's dare is open -> the dare
//  - 6-11 PM, all tasks finished for the day, no review yet -> "day's done, do your review"
function hourlyText(state, n) {
  if (isQuiet(state)) return '';
  const day = state.days[n.date];
  // Play mode: no task talk. Only the dare, between 4 and 10 PM.
  const step = stepOf(state);
  const open = !day?.dare?.done && !step.home;
  const dareText = `${styleLine(styleKey(state.profile), 'courage', { seed: n.mins / 30 })} ${step.private ? 'Open Play for your next step.' : `Your dare: ${step.text}`}`;
  const dareTime = (a, b) => open && n.mins >= a && n.mins < b;
  if (day?.fun?.on) return dareTime(16 * 60, 22 * 60) ? dareText : '';
  const { current, last } = locate(day, n.mins);
  if (day?.focus || (current && !current.done)) return spokenNow(state);
  if (!(day?.started > 0) && !day?.blocks?.some((b) => b.done) && n.mins >= 15 * 60 && n.mins < 15 * 60 + 30) {
    return `It's three o'clock and you haven't started anything today. Open Coach, tap Start, and do ten minutes. That's all.`;
  }
  if (dareTime(17 * 60, 17 * 60 + 30)) return dareText;
  if ((day?.blocks || []).length && last && n.mins >= toMin(last.end) && n.mins >= 18 * 60 && n.mins < 23 * 60 && !day.review) return spokenNow(state);
  return '';
}

// For hourly Shortcut automations.
//  ?format=json -> { speaks, say, mode }  mode is "cloud" (play the natural voice), "device" (use Speak Text / Zoe) or "none" (nothing to say)
//  no format    -> the spoken audio itself (or a moment of silence), for Play Sound
export async function GET(req) {
  if (!authed(req)) return deny();
  const state = await loadState();
  const n = now();
  if (materialize(state, n.date)) await saveState(state);
  const text = hourlyText(state, n);
  const mode = text ? voiceMode(state) : 'none';

  if (new URL(req.url).searchParams.get('format') === 'json') {
    return Response.json({ speaks: !!text, say: text, mode, quiet: isQuiet(state) ? 'yes' : 'no' });
  }
  if (new URL(req.url).searchParams.get('debug') === '1') { // shows what the voice call did, as text
    const spoken = redact(text || 'Debug test line. If you can hear this, the voice works.', state.profile).slice(0, 300);
    if (mode === 'device') return Response.json({ mode, note: 'Cloud voice is paused; the shortcut would use Zoe', downUntil: state.tts?.downUntil || null, chars: state.tts?.chars || 0 });
    const out = await synthesize(spoken, resolveVoice(state, state.settings?.cloudVoice));
    const bytes = out.data ? (out.data.byteLength ?? out.data.length ?? 0) : 0;
    try { const fresh = await loadState(); recordTts(fresh, out.error ? { status: out.status } : { chars: spoken.length, voice: resolveVoice(state, state.settings?.cloudVoice) }); await saveState(fresh); } catch {}
    return Response.json({ mode, spoken, ok: !out.error, error: out.error || null, status: out.status || null, contentType: out.type || null, bytes });
  }
  const quietWav = (why) => new Response(silence(), { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store', ...(why ? { 'X-Coach-Error': why } : {}) } });
  if (mode !== 'cloud') return quietWav();

  // The cloud voice never gets your name or mission (see redact). Zoe, on the phone, keeps the real text.
  const spoken = redact(text, state.profile).slice(0, 1000);
  const voice = resolveVoice(state, state.settings?.cloudVoice);
  const out = await synthesize(spoken, voice);
  try { // reload right before saving so we don't overwrite anything changed meanwhile
    const fresh = await loadState();
    recordTts(fresh, out.error ? { status: out.status } : { chars: spoken.length, voice });
    await saveState(fresh);
  } catch (e) { console.error('RECORD FAILED', e); }
  if (out.error) return quietWav(out.error); // the next hourly check will see mode "device" and use Zoe
  return new Response(out.data, { headers: { 'Content-Type': out.type, 'Cache-Control': 'no-store' } });
}
