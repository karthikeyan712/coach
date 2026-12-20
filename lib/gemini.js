// Gemini (free tier via Google AI Studio key). Model is configurable because Google renames models often.
const MODELS = [process.env.GEMINI_MODEL || 'gemini-flash-latest', 'gemini-flash-lite-latest'];

export async function gemini(prompt, { json = false, timeoutMs = 25000 } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY missing');
  let lastErr;
  for (const model of MODELS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, ...(json ? { responseMimeType: 'application/json' } : {}) },
          }),
        }
      );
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
