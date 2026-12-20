// Gemini (free tier via Google AI Studio key). Model names are configurable because Google renames models often.
// "smart" = Flash (few calls a day: planning). "light" = Flash-Lite (chat, distraction help, review): much higher free daily limit.
const SMART = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const LIGHT = process.env.GEMINI_LIGHT_MODEL || 'gemini-flash-lite-latest';

export async function gemini(prompt, { json = false, timeoutMs = 25000, tier = 'light' } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  // Try the chosen model first, then the other one if it fails (e.g. daily limit reached).
  const models = tier === 'smart' ? [SMART, LIGHT] : [LIGHT, SMART];
  let lastErr;
  for (const model of models) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: json ? 4000 : 600, ...(json ? { responseMimeType: 'application/json' } : {}) },
        }),
      });
      clearTimeout(t);
      if (!res.ok) throw new Error(`Gemini ${model} ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      if (!text) throw new Error('Empty Gemini reply');
      return json ? JSON.parse(text.replace(/^```json|```$/g, '').trim()) : text.trim();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}
