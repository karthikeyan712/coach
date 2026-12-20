// Every request must carry your secret: header x-coach-key, or ?k= in the URL (for Shortcuts).
export function authed(req) {
  const secret = process.env.APP_SECRET;
  if (!secret) return true; // local dev without a secret
  const url = new URL(req.url);
  return (req.headers.get('x-coach-key') || url.searchParams.get('k')) === secret;
}
export const deny = () => Response.json({ error: 'Wrong or missing key' }, { status: 401 });
export async function body(req) {
  if (req.method === 'GET') return {};
  try { return await req.json(); } catch { return {}; }
}
