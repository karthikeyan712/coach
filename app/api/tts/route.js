import { authed, deny, body } from '@/lib/auth';
import { loadState } from '@/lib/store';
export const dynamic = 'force-dynamic';

// Natural voice from Cloudflare Workers AI. Free plan: 10,000 "neurons" a day, no card needed.
// Aura-1 uses about 1,364 neurons per 1,000 characters (about 7,000 characters a day free).
// MeloTTS (open-source) uses almost nothing, so it is the "saves quota" choice.
// Only the sentence being spoken is sent to Cloudflare. Nothing is stored here.
const VOICES = [
  ['aura:luna', 'Luna · female'],
  ['aura:asteria', 'Asteria · female'],
  ['aura:athena', 'Athena · female'],
  ['aura:hera', 'Hera · female'],
  ['aura:orion', 'Orion · male'],
  ['aura:arcas', 'Arcas · male'],
  ['aura:perseus', 'Perseus · male'],
  ['melo:en', 'Melo · lighter, saves quota'],
];
const DEFAULT = 'aura:luna';

const ready = () => !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);

function silence() {
  const n = 2400, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(24000, 24); b.writeUInt32LE(24000, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}

async function run(model, input) {
  return fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${model}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

// Cloudflare answers with raw audio for some models and JSON with base64 audio for others.
async function toAudio(res) {
  const type = res.headers.get('content-type') || '';
  if (type.includes('json')) {
    const j = await res.json().catch(() => ({}));
    const b64 = j?.result?.audio || j?.audio;
    if (!b64) return null;
    return { data: Buffer.from(b64, 'base64'), type: 'audio/mpeg' };
  }
  const data = Buffer.from(await res.arrayBuffer());
  if (!data.length) return null;
  return { data, type: type.startsWith('audio/') ? type : 'audio/mpeg' };
}

export async function GET(req) {
  if (!authed(req)) return deny();
  return Response.json({ ready: ready(), voices: VOICES, defaultVoice: DEFAULT });
}

export async function POST(req) {
  if (!authed(req)) return deny();
  if (!ready()) return Response.json({ error: 'Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Vercel' }, { status: 503 });
  const b = await body(req);
  const text = String(b.text || '').trim().slice(0, 1000);
  // Silent mode gives an empty line: return a moment of silence so a Shortcut's Play Sound doesn't fail.
  if (!text) return new Response(silence(), { headers: { 'Content-Type': 'audio/wav' } });
  // Shortcuts send only the text: use the voice picked in the app (saved in settings).
  let saved = {};
  if (!b.voice) { try { saved = (await loadState()).settings || {}; } catch {} }
  const want = b.voice || saved.cloudVoice;
  const voice = VOICES.some(([v]) => v === want) ? want : DEFAULT;
  const [kind, name] = voice.split(':');

  let res;
  if (kind === 'melo') {
    res = await run('@cf/myshell-ai/melotts', { prompt: text, lang: 'en' });
  } else {
    res = await run('@cf/deepgram/aura-1', { text, speaker: name, encoding: 'mp3' });
    if (res.status === 400) res = await run('@cf/deepgram/aura-1', { text, speaker: name }); // in case mp3 isn't accepted
  }
  if (!res.ok) {
    const why = res.status === 401 || res.status === 403 ? 'Cloudflare key or account ID is wrong' : res.status === 429 ? 'Free daily limit reached, try tomorrow' : `Cloudflare error ${res.status}`;
    return Response.json({ error: why }, { status: res.status === 429 ? 429 : res.status === 401 || res.status === 403 ? 401 : 502 });
  }
  const audio = await toAudio(res);
  if (!audio) return Response.json({ error: 'No audio came back' }, { status: 502 });
  return new Response(audio.data, { headers: { 'Content-Type': audio.type, 'Cache-Control': 'private, max-age=86400' } });
}
