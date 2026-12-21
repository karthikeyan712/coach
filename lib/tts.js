import { now } from '@/lib/coach';

// Natural voice from Cloudflare Workers AI. Free plan: 10,000 "neurons" a day, no card needed.
// Aura-1 uses about 1,364 neurons per 1,000 characters (about 7,000 characters a day free).
// MeloTTS (open-source) uses almost nothing, so it is the "saves quota" choice.
// Only the sentence being spoken is sent to Cloudflare. Nothing is stored here.
export const VOICES = [
  ['aura:luna', 'Luna · female'],
  ['aura:asteria', 'Asteria · female'],
  ['aura:athena', 'Athena · female'],
  ['aura:hera', 'Hera · female'],
  ['aura:orion', 'Orion · male'],
  ['aura:arcas', 'Arcas · male'],
  ['aura:perseus', 'Perseus · male'],
  ['melo:en', 'Melo · lighter, saves quota'],
];
export const DEFAULT_VOICE = 'aura:luna';

// Free-allowance guard. Aura costs about 1.36 neurons per character, and the free plan has 10,000 a day,
// so about 7,300 characters. Stop at 6,000 and let the phone's own voice (Zoe) take over for the rest of the day.
const LIMIT_CHARS = 6000;

// 'cloud' = use the natural voice, 'device' = tell the Shortcut to use Speak Text (Zoe) instead.
export function voiceMode(state) {
  if (!ttsReady()) return 'device';
  const t = state?.tts || {};
  if (t.downUntil && Date.now() < t.downUntil) return 'device';
  if (t.date === now().date && (t.chars || 0) >= LIMIT_CHARS) return 'device';
  return 'cloud';
}

// Remember what was spoken today, or that Cloudflare just failed. The caller saves the state.
export function recordTts(state, { chars = 0, voice = '', status = 0 }) {
  const date = now().date;
  const t = { ...(state.tts || {}) };
  if (t.date !== date) { t.date = date; t.chars = 0; }
  if (!status) {
    if (!String(voice).startsWith('melo')) t.chars += chars; // Melo costs almost nothing
  } else if (status === 429) {
    const d = new Date();
    t.downUntil = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 15); // just after the daily reset
  } else {
    t.downUntil = Date.now() + 60 * 60 * 1000; // try again in an hour
  }
  state.tts = t;
}

export const ttsReady = () => !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);

// A moment of silence, so a Shortcut's "Play Sound" never fails when there is nothing to say.
export function silence() {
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

// Returns { data, type } or { error, status }.
export async function synthesize(text, wanted) {
  if (!ttsReady()) return { error: 'Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in Vercel', status: 503 };
  const voice = VOICES.some(([v]) => v === wanted) ? wanted : DEFAULT_VOICE;
  const [kind, name] = voice.split(':');
  let res;
  if (kind === 'melo') {
    res = await run('@cf/myshell-ai/melotts', { prompt: text, lang: 'en' });
  } else {
    res = await run('@cf/deepgram/aura-1', { text, speaker: name, encoding: 'mp3' });
    if (res.status === 400) res = await run('@cf/deepgram/aura-1', { text, speaker: name }); // in case mp3 isn't accepted
  }
  if (!res.ok) {
    const bad = res.status === 401 || res.status === 403;
    const why = bad ? 'Cloudflare key or account ID is wrong' : res.status === 429 ? 'Free daily limit reached, try tomorrow' : `Cloudflare error ${res.status}`;
    return { error: why, status: res.status === 429 ? 429 : bad ? 401 : 502 };
  }
  const audio = await toAudio(res);
  return audio || { error: 'No audio came back', status: 502 };
}

// Private details never go to Cloudflare. Spoken lines can contain your first name and the "Remember why: <mission>" line;
// swap those for neutral words before sending. (The phone's own voice, Zoe, still gets the real text.)
export function redact(text, profile = {}) {
  let t = String(text || '');
  const mission = profile.mission?.trim();
  if (mission) t = t.split(mission).join('your reason');
  const name = profile.name?.trim();
  if (name) t = t.replace(new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), 'friend');
  return t;
}
