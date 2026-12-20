import { authed, deny, body } from '@/lib/auth';
import { loadState, saveState } from '@/lib/store';
import { chat } from '@/lib/coach';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!authed(req)) return deny();
  const { message } = await body(req);
  if (!message?.trim()) return Response.json({ reply: 'Say something and I will help.' });
  const state = await loadState();
  try {
    const reply = await chat(state, message.trim());
    state.chat = [...(state.chat || []), { role: 'user', text: message.trim() }, { role: 'coach', text: reply }];
    await saveState(state);
    return Response.json({ reply });
  } catch (e) {
    return Response.json({ reply: 'I could not reach Gemini just now. Check your API key or try again in a minute.', error: String(e.message || e) }, { status: 502 });
  }
}
