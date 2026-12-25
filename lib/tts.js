import { now, styleKey } from '@/lib/coach';
import { hostOf } from '@/lib/styles';
import { HER_VOICE } from '@/lib/women';

// Natural voice from Cloudflare Workers AI. Free plan: 10,000 "neurons" a day, no card needed.
// Aura-1 uses about 1,364 neurons per 1,000 characters (about 7,000 characters a day free).
// MeloTTS (open-source) uses almost nothing, so it is the "saves quota" choice.
// Only the sentence being spoken is sent to Cloudflare. Nothing is stored here.
// Aura-2 has far more voices but uses twice as much of the allowance.
export const VOICES = [
  ['match', '✦ Whoever coaches you today'],
  ['aura:luna', 'Luna · female', 'Standard'],
  ['aura:asteria', 'Asteria · female', 'Standard'],
  ['aura:athena', 'Athena · female', 'Standard'],
  ['aura:hera', 'Hera · female', 'Standard'],
  ['aura:orion', 'Orion · male', 'Standard'],
  ['aura:arcas', 'Arcas · male', 'Standard'],
  ['aura:perseus', 'Perseus · male', 'Standard'],
  ...[['apollo', 'male'], ['odysseus', 'male, calm'], ['draco', 'male, British'], ['hyperion', 'male, Australian'], ['hermes', 'male'], ['orpheus', 'male'], ['zeus', 'male, deep'], ['atlas', 'male'], ['mars', 'male'], ['jupiter', 'male'], ['neptune', 'male'], ['orion', 'male'],
    ['thalia', 'female'], ['helena', 'female'], ['andromeda', 'female'], ['pandora', 'female, British'], ['theia', 'female, Australian'], ['amalthea', 'female, Filipino'], ['electra', 'female'], ['aurora', 'female'], ['cora', 'female'], ['janus', 'female'], ['iris', 'female'], ['juno', 'female']]
    .map(([v, d]) => [`aura2:${v}`, `${v[0].toUpperCase()}${v.slice(1)} · ${d}`, 'Newer (uses 2x allowance)']),
  ['melo:en', 'Melo · saves allowance', 'Light'],
];
export const DEFAULT_VOICE = 'aura:luna';
// 'match' = the woman who has the coach style of the day, in the voice you gave her.
export function resolveVoice(state, wanted) {
  if (wanted !== 'match') return wanted;
  const { who } = hostOf(styleKey(state?.profile));
  return state?.settings?.herVoices?.[who] || HER_VOICE[who][0];
}

// Free-allowance guard. Aura costs about 1.36 neurons per character, and the free plan has 10,000 a day,
// so about 7,300 characters. Stop at 6,000 and let the phone's own voice (Zoe) take over for the rest of the day.
const LIMIT_CHARS = 6000;
// Voices inside the app (the four coaches, previews) may use this much of it. The rest is kept for the hourly voice.
export const APP_CHARS = 2500;

// 'cloud' = use the natural voice, 'device' = tell the Shortcut to use Speak Text (Zoe) instead.
export function voiceMode(state, limit = LIMIT_CHARS) {
  if (!ttsReady()) return 'device';
  const t = state?.tts || {};
  if (t.downUntil && Date.now() < t.downUntil) return 'device';
  if (t.date === now().date && (t.chars || 0) >= limit) return 'device';
  return 'cloud';
}

// Remember what was spoken today, or that Cloudflare just failed. The caller saves the state.
export function recordTts(state, { chars = 0, voice = '', status = 0 }) {
  const date = now().date;
  const t = { ...(state.tts || {}) };
  if (t.date !== date) { t.date = date; t.chars = 0; }
  if (!status) {
    if (!String(voice).startsWith('melo')) t.chars += chars * (String(voice).startsWith('aura2') ? 2 : 1); // Melo costs almost nothing, Aura-2 double
  } else if (status === 429) {
    const d = new Date();
    t.full = true; // Cloudflare itself says the day's allowance is gone
    t.downUntil = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 15); // just after the daily reset
  } else {
    t.full = false;
    t.downUntil = Date.now() + 60 * 60 * 1000; // try again in an hour
  }
  state.tts = t;
}

export const ttsReady = () => !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);

// Which voices the hourly check should try, best first. Melo costs almost nothing, so it steps in when the good voice is used up.
export function hourlyVoices(state, voice) {
  if (!ttsReady()) return [];
  const t = state?.tts || {}, down = t.downUntil && Date.now() < t.downUntil;
  if (down && t.full) return [];
  return [...(voiceMode(state) === 'cloud' ? [voice] : []), 'melo:en'].filter((v, i, a) => a.indexOf(v) === i);
}
// Last 40 hourly checks: when, what was said, or why it was quiet. Shown in Settings.
export function logHourly(state, e) {
  const t = { ...(state.tts || {}) }, old = t.log || [], last = old[old.length - 1];
  t.log = [...(last && e.at - last.at < 3 * 60000 ? old.slice(0, -1) : old), e].slice(-40); // a Shortcut may ask twice for one check
  state.tts = t;
}

// Two soft bells: no voice is available, but you still hear that something is due.
export function chime() {
  const rate = 24000, n = Math.floor(rate * 1.6), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  const bell = (t, f) => (t < 0 ? 0 : Math.sin(2 * Math.PI * f * t) * Math.exp(-4 * t) * Math.min(1, t * 200));
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(12000 * (bell(i / rate, 660) + bell(i / rate - 0.45, 880)) / 1.4), 44 + i * 2);
  return b;
}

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
    const model = kind === 'aura2' ? '@cf/deepgram/aura-2-en' : '@cf/deepgram/aura-1';
    res = await run(model, { text, speaker: name, encoding: 'mp3' });
    if (res.status === 400) res = await run(model, { text, speaker: name }); // in case mp3 isn't accepted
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
  if (mission && !profile.missionVoice) { // unless you allowed it in You → Mission
    t = t.split(`Remember why: ${mission}.`).join(''); // drop the whole sentence, so it never says "your reason"
    t = t.split(mission).join('your reason');
  }
  t = t.replace(/\s{2,}/g, ' ').trim();
  const name = profile.name?.trim();
  if (name) t = t.replace(new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), 'friend');
  return t;
}
