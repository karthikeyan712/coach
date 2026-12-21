import { authed, deny, body } from '@/lib/auth';
export const dynamic = 'force-dynamic';

// Natural voice from Microsoft Azure Speech (free F0 tier: 0.5M characters a month).
// Only the sentence being spoken is sent to Microsoft. Nothing is stored here.
const VOICES = [
  ['en-IN-NeerjaNeural', 'Neerja · Indian English, female'],
  ['en-IN-PrabhatNeural', 'Prabhat · Indian English, male'],
  ['en-IN-KavyaNeural', 'Kavya · Indian English, female'],
  ['en-IN-AaravNeural', 'Aarav · Indian English, male'],
  ['en-US-AvaMultilingualNeural', 'Ava · American, female'],
  ['en-US-AndrewMultilingualNeural', 'Andrew · American, male'],
  ['en-GB-SoniaNeural', 'Sonia · British, female'],
];
const DEFAULT = 'en-IN-NeerjaNeural';

const ready = () => !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
const esc = (s) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

export async function GET(req) {
  if (!authed(req)) return deny();
  return Response.json({ ready: ready(), voices: VOICES, defaultVoice: DEFAULT });
}

export async function POST(req) {
  if (!authed(req)) return deny();
  if (!ready()) return Response.json({ error: 'Add AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in Vercel' }, { status: 503 });
  const b = await body(req);
  const text = String(b.text || '').trim().slice(0, 1000);
  if (!text) return Response.json({ error: 'No text' }, { status: 400 });
  const voice = VOICES.some(([v]) => v === b.voice) ? b.voice : DEFAULT;
  const rate = Math.max(0.7, Math.min(1.4, Number(b.rate) || 1));
  const pct = `${rate >= 1 ? '+' : ''}${Math.round((rate - 1) * 100)}%`;
  const lang = voice.slice(0, 5);
  const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${lang}'><voice name='${voice}'><prosody rate='${pct}'>${esc(text)}</prosody></voice></speak>`;

  const res = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'coach',
    },
    body: ssml,
  });
  if (!res.ok) {
    const why = res.status === 401 ? 'Azure key or region is wrong' : res.status === 429 ? 'Azure free limit reached for now' : `Azure error ${res.status}`;
    return Response.json({ error: why }, { status: res.status === 429 ? 429 : 502 });
  }
  return new Response(await res.arrayBuffer(), { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=86400' } });
}
