import { authed, deny, body } from '@/lib/auth';
import { loadState, saveTts } from '@/lib/store';
import { VOICES, DEFAULT_VOICE, ttsReady, silence, synthesize, voiceMode, APP_CHARS, recordTts, redact, resolveVoice } from '@/lib/tts';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!authed(req)) return deny();
  return Response.json({ ready: ttsReady(), voices: VOICES, defaultVoice: DEFAULT_VOICE });
}

export async function POST(req) {
  if (!authed(req)) return deny();
  if (!ttsReady()) return Response.json({ error: 'Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Vercel' }, { status: 503 });
  const b = await body(req);
  const text = String(b.text || '').trim().slice(0, 1000);
  // Silent mode gives an empty line: return a moment of silence so a Shortcut's Play Sound doesn't fail.
  if (!text) return new Response(silence(), { headers: { 'Content-Type': 'audio/wav' } });
  let saved = {}, state = null;
  try { state = await loadState(); saved = state.settings || {}; } catch {}
  // Over today's free allowance (or Cloudflare just failed): say so, the app then uses the phone's voice.
  // Spark can use the simple voice then: it costs almost nothing.
  const over = state && voiceMode(state, APP_CHARS) === 'device', t = state?.tts || {}, light = over && b.light && !(t.downUntil && Date.now() < t.downUntil);
  if (over && !light) return Response.json({ error: 'Natural voice paused for now, using the phone voice' }, { status: 429 });
  // Shortcuts send only the text: use the voice picked in the app (saved in settings).
  const voice = light ? 'melo:en' : resolveVoice(state, b.voice || saved.cloudVoice);
  const spoken = redact(text, state?.profile);
  const out = await synthesize(spoken, voice);
  try {
    const fresh = await loadState();
    recordTts(fresh, out.error ? { status: out.status } : { chars: spoken.length, voice });
    await saveTts(fresh.tts);
  } catch {}
  if (out.error) return Response.json({ error: out.error }, { status: out.status });
  return new Response(out.data, { headers: { 'Content-Type': out.type, ...(light ? { 'x-light': '1' } : {}), 'Cache-Control': 'private, max-age=86400' } });
}
