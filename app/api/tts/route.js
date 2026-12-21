import { authed, deny, body } from '@/lib/auth';
import { loadState } from '@/lib/store';
import { VOICES, DEFAULT_VOICE, ttsReady, silence, synthesize } from '@/lib/tts';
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
  // Shortcuts send only the text: use the voice picked in the app (saved in settings).
  let saved = {};
  if (!b.voice) { try { saved = (await loadState()).settings || {}; } catch {} }
  const out = await synthesize(text, b.voice || saved.cloudVoice);
  if (out.error) return Response.json({ error: out.error }, { status: out.status });
  return new Response(out.data, { headers: { 'Content-Type': out.type, 'Cache-Control': 'private, max-age=86400' } });
}
