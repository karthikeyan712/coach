// The coaching brain: time helpers, what-to-do-now logic, spoken lines, and Gemini prompts.
import { gemini } from './gemini';

export const TZ = process.env.COACH_TZ || 'Asia/Kolkata';
const OFFSET = process.env.COACH_TZ_OFFSET || '+05:30';

export function now(d = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'long',
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  const hour = p.hour === '24' ? '00' : p.hour;
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${hour}:${p.minute}`, mins: +hour * 60 + +p.minute, weekday: p.weekday };
}

export function addDays(date, n) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const weekdayIdx = (date) => new Date(date + 'T12:00:00Z').getUTCDay();
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const isQuiet = (state) => !!state.settings?.quiet && (!state.settings.quietUntil || Date.now() < state.settings.quietUntil);

// Put fixed-routine tasks into a day (if not already there or deleted for that day). Returns true if changed.
export function materialize(state, date) {
  const existing = state.days[date];
  const day = existing || { date, blocks: [], courage: [], bigThree: [], briefing: '', distractions: 0 };
  const skip = day.skipRoutines || [];
  let changed = !existing;
  if (!day.courage?.length) { day.courage = courageFor(state); changed = true; }
  for (const r of state.routines || []) {
    if (!r.days?.includes(weekdayIdx(date)) || skip.includes(r.id) || day.blocks.some((b) => b.routineId === r.id)) continue;
    day.blocks.push({ id: `r-${r.id}-${date}`, routineId: r.id, title: r.title, detail: r.detail || '', start: r.start, end: r.end, important: !!r.important, type: 'personal', done: false, source: 'routine' });
    changed = true;
  }
  if (changed) {
    day.blocks.sort((a, b) => toMin(a.start) - toMin(b.start));
    state.days[date] = day;
  }
  return changed;
}

// ---------- Start: pick ONE thing (no AI) ----------
const SKIP_TYPES = ['break', 'meal', 'review'];
export function pickTask(state, date, mins) {
  const day = state.days[date] || { blocks: [] };
  const open = (day.blocks || []).filter((b) => !b.done && !b.skipped && !SKIP_TYPES.includes(b.type)).sort((a, b) => toMin(a.start) - toMin(b.start));
  const inbox = (state.inbox || []).filter((t) => !t.done && t.snooze !== date);
  const asBlock = (b) => b && { src: 'block', id: b.id, title: b.title, detail: b.detail || '' };
  const asTask = (t) => t && { src: 'inbox', id: t.id, title: t.text, detail: t.step || '' };
  return asBlock(open.find((b) => b.important && toMin(b.end) <= mins))
    || asBlock(open.find((b) => toMin(b.start) <= mins && mins < toMin(b.end)))
    || asTask(inbox.find((t) => t.important))
    || asBlock(open.find((b) => toMin(b.end) <= mins && b.type === 'work'))
    || asBlock(open.find((b) => toMin(b.start) > mins && toMin(b.start) - mins <= 60))
    || asTask(inbox.slice().sort((a, b) => (a.created || 0) - (b.created || 0))[0])
    || asBlock(open.find((b) => toMin(b.start) > mins))
    || null;
}
export function findTask(state, date, src, id) {
  if (src === 'inbox') { const t = (state.inbox || []).find((x) => x.id === id); return t && { src, id, title: t.text, detail: t.step || '' }; }
  const b = (state.days[date]?.blocks || []).find((x) => x.id === id);
  return b && { src: 'block', id, title: b.title, detail: b.detail || '' };
}

// ---------- Distraction rescue (no AI: nothing private leaves the database) ----------
import { RESETS, pickRandom } from './rescue.js';
export const RESCUE = RESETS;

// ---------- Focus sessions: runs until you stop it, minutes are logged ----------
export function focusMinutes(focus, at = Date.now()) {
  return Math.max(0, Math.min(180, Math.round((at - focus.startedAt) / 60000)));
}
// Ends any running focus on a day and adds its minutes to the day's total.
export function closeFocus(day, at = Date.now()) {
  const f = day?.focus;
  if (!f) return 0;
  const mins = focusMinutes(f, at);
  day.focusMins = (day.focusMins || 0) + mins;
  day.sessions = [...(day.sessions || []), { title: f.title, mins, at: f.startedAt }].slice(-30);
  day.focus = null;
  return mins;
}

export function rescueLine(state, kind, taskTitle) {
  const base = RESETS[kind] ? pickRandom(RESETS[kind]).join(' ') : 'Good catch. Phone face down, stand up, drink some water.';
  const end = taskTitle ? ` Then ten minutes on ${taskTitle}. Only ten.` : ' Then pick one small thing and do ten minutes.';
  const open = { sensei: 'Caught it. Good. Now act.', lasso: 'Hey, you noticed. That is the hard part, friend.', miyagi: 'You saw the wave. Now step out of it.', gentle: 'Well done for noticing. No guilt.' }[styleKey(state.profile)] || 'Good catch.';
  return `${open} ${base}${end}`;
}

export const toMin = (hm) => { const [h, m] = (hm || '0:0').split(':').map(Number); return h * 60 + m; };
export function nice12(hm) {
  const [h, m] = (hm || '0:0').split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export function spokenTime(hm) {
  let [h, m] = hm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return m ? `${h}:${String(m).padStart(2, '0')} ${ap}` : `${h} ${ap}`;
}
const partOfDay = (mins) => (mins < 720 ? 'morning' : mins < 1020 ? 'afternoon' : 'evening');
export const uid = () => Math.random().toString(36).slice(2, 9);

export const STYLES = {
  sensei: 'a tough martial-arts sensei in the spirit of Cobra Kai: short, punchy, demanding, zero excuses, uses dojo language (reps, show up, strike first), but it is obvious you want him to win',
  lasso: 'a warm, funny, endlessly optimistic coach in the spirit of Ted Lasso: believes in him completely, light humour and folksy comparisons, kind, but still clearly asks him to do the thing now',
  miyagi: 'a calm, wise teacher in the spirit of Mr. Miyagi from Karate Kid: few words, one short parable or simple everyday image, then one clear action, patient and never preachy',
  gentle: 'a gentle, encouraging coach: soft and supportive, celebrates every small step',
};
export const styleKey = (p) => ({ firm: 'sensei', balanced: 'lasso' }[p?.style] || p?.style || 'sensei');
const styleText = (p) => STYLES[styleKey(p)] || STYLES.sensei;

export const COURAGE_LADDER = [
  'Make eye contact and smile at 3 people today.',
  'Say a simple hi to 3 people: a shopkeeper, someone at the gym, a neighbour.',
  'Ask 2 strangers a small question: directions, the time, a food recommendation.',
  'Give 1 genuine compliment to a stranger. Then walk away. That is the whole task.',
  'Start a 2-minute chat with someone at the gym or a café.',
  'Record a 30-second reel talking to camera about your app. Do not post it.',
  'Post one reel. Done beats perfect.',
  'Have a friendly 2-minute chat with a woman you find interesting. No agenda.',
  'After a good chat, ask to stay in touch: Instagram or number.',
  'Invite someone you connected with for coffee.',
];

export function courageFor(state) {
  const lvl = Math.min(Math.max(state.courageLevel || 1, 1), COURAGE_LADDER.length);
  return [{ id: uid(), text: COURAGE_LADDER[lvl - 1], done: false }];
}

export function dayOf(state, date) {
  return state.days[date];
}

export function locate(day, mins) {
  const blocks = (day?.blocks || []).slice().sort((a, b) => toMin(a.start) - toMin(b.start));
  const current = blocks.find((b) => toMin(b.start) <= mins && mins < toMin(b.end));
  const next = blocks.find((b) => toMin(b.start) > mins && !b.done);
  const last = blocks[blocks.length - 1];
  return { blocks, current, next, last };
}

function pushLine(state, mins) {
  const mission = state.profile.mission?.trim();
  const lines = {
    sensei: [
      'Phone face down. One task. Strike first.',
      'Nobody is coming to do this for you. That is good news. It is in your hands.',
      'Excuses don\'t build anything. Reps do. Go.',
      'You don\'t need to feel ready. You need to start.',
    ],
    lasso: [
      'I believe in you, and honestly, that should be enough for both of us. Let\'s go.',
      'Small steps still count as steps, my friend. Take the next one.',
      'Be curious, not scared. Two minutes on the task and see what happens.',
      'You\'ve got this. And if you don\'t yet, you will in about ten minutes.',
    ],
    miyagi: [
      'A tree grows one ring at a time. Today, one task.',
      'First the hands learn, then the courage follows. Begin.',
      'The river does not think about the sea. It just moves. Move.',
      'Calm mind, one breath, then start.',
    ],
    gentle: [
      'You\'re doing better than you think. Just the next small step.',
      'Be kind to yourself, and start with two minutes.',
      'Every small step counts. I\'m proud of you for showing up.',
    ],
  }[styleKey(state.profile)] || [];
  const all = [...lines, mission && `Remember why: ${mission}.`].filter(Boolean);
  return all[Math.floor(mins / 7) % all.length];
}

// What the phone says when a Shortcut asks "what now?"
export function spokenNow(state) {
  const n = now();
  const day = dayOf(state, n.date);
  const name = state.profile.name || 'friend';
  if (day?.focus) {
    const m = focusMinutes(day.focus);
    return m < 2 ? `Focus time. You just started ${day.focus.title}. Keep going.` : `You've been on ${day.focus.title} for ${m} minutes. Keep going. Tap done in Coach when you stop.`;
  }
  if (!day?.blocks?.length) {
    return `Hey ${name}. It's ${spokenTime(n.hm)}. You don't need a perfect plan. Open Coach, tap Start, and do ten minutes on one thing.`;
  }
  const { current, next, last } = locate(day, n.mins);
  let s;
  if (current && !current.done) {
    s = `It's ${spokenTime(n.hm)}. Right now: ${current.title}. ${current.detail ? 'Start with: ' + current.detail + '. ' : ''}Don't think, just start ten minutes.`;
  } else if (current && current.done) {
    s = `You already finished ${current.title}. Good work.${next ? ` Next up at ${spokenTime(next.start)}: ${next.title}. Use the gap to clear one small task, not your phone.` : ''}`;
  } else if (next) {
    s = `It's ${spokenTime(n.hm)}. Free slot until ${spokenTime(next.start)}, then ${next.title}. Do one small task from your list now.`;
  } else if (last && n.mins >= toMin(last.end)) {
    const done = day.blocks.filter((b) => b.done).length;
    return `Day's done, ${name}. You finished ${done} of ${day.blocks.length} tasks. Open Coach for your 2-minute review, check tomorrow's plan, then put the phone away and sleep on time.`;
  } else {
    s = `It's ${spokenTime(n.hm)}. Check Coach for your next move.`;
  }
  if (!(day.started > 0) && n.mins >= 11 * 60 && n.mins < 21 * 60) s += ` You haven't started anything yet today. Open Coach and tap Start. Ten minutes, that's all.`;
  const missed = day.blocks.filter((b) => b.important && !b.done && toMin(b.end) <= n.mins);
  if (missed.length) s += ` Don't skip this one: ${missed[0].title} is still not done. Fit it in before the day ends.`;
  const courageLeft = (day.courage || []).filter((c) => !c.done);
  if (courageLeft.length && n.mins >= 14 * 60 && n.mins < 20 * 60) s += ` Courage rep still pending: ${courageLeft[0].text.replace(/[.!?]?$/, '.')}`;
  return `${s} ${pushLine(state, n.mins)}`;
}

// Only what the AI needs. Never sent: name, mission, goals, notes, distraction details, ideas.
function context(state, n) {
  const p = state.profile;
  const projects = (p.projects || []).map((x) => x.trim()).filter(Boolean);
  const inbox = state.inbox.filter((t) => !t.done).slice(0, 15).map((t) => `- ${t.important ? '[MUST DO] ' : ''}${t.text}`).join('\n') || '(empty)';
  return `He works alone from home and his main struggle is starting tasks (he plans a lot, then delays).
Active projects: ${projects.join('; ') || '(not set)'}
Wake ${p.wake}, sleep ${p.sleep}.
Speak as ${styleText(p)}.
Open tasks:
${inbox}
Today is ${n.weekday} ${n.date}, current time ${n.hm}.`;
}

export async function planDay(state, extra = '', opts = {}) {
  const n = now();
  const date = opts.date || n.date;
  const isToday = date === n.date;
  const startFrom = isToday ? Math.max(n.mins, toMin(state.profile.wake)) : toMin(state.profile.wake);
  const yesterday = Object.keys(state.days).filter((d) => d < date).sort().pop();
  const carry = yesterday ? (state.days[yesterday].blocks || []).filter((b) => !b.done && (b.type === 'work' || b.important)).map((b) => (b.important ? '[MUST DO] ' : '') + b.title) : [];
  const keep = opts.keep || [];
  const prompt = `You are his personal coach and co-founder. ${isToday ? 'Plan the rest of his day today.' : `Plan his whole day for tomorrow, ${WEEKDAYS[weekdayIdx(date)]} ${date}.`}
${context(state, n)}
Unfinished work from the previous day: ${carry.join('; ') || 'none'}
Extra notes for today: ${extra || 'none'}
Already fixed in today's timeline (do not overlap these, do not repeat them): ${keep.map((b) => `${b.start}-${b.end} ${b.title}`).join('; ') || 'none'}

Rules:
- Schedule from ${String(Math.floor(startFrom / 60)).padStart(2, '0')}:${String(startFrom % 60).padStart(2, '0')} until ${state.profile.sleep}. 24h "HH:MM" times, no overlaps, blocks in order.
- Pick the 3 most important outcomes for today ("bigThree"), based on goal priority. Concrete and finishable today.
- Deep work blocks are 50-90 minutes, each with ONE specific, small first action in "detail" (e.g. "Open Canva and write the hook line"). No vague titles like "work on app".
- Cap routine time hard: gym 75 min including travel, each meal 30 min, getting ready 30 min. Put short 10-15 min breaks between deep work blocks.
- Include one "courage" block of 20-30 min for his courage rep, outside the house where possible.
- Include a 10 min "review" block 30-60 min before sleep, and a phone-down wind-down at the end.
- Respect his fixed routine where given.\n- Plan at most 3 deep work blocks. A realistic day beats a full one.\n- Anything marked [MUST DO] must get a block today and that block gets "important": true. Also set "important": true on the blocks for the big three. Everything else "important": false.\n- In the briefing, say times in 12-hour form like "9 AM" or "2:30 PM".
- "briefing": what he hears out loud in the morning. Under 90 words, spoken style, direct and warm, like a coach who believes in him. Name the big three. No emojis, no markdown.

Return JSON only:
{"briefing": string, "bigThree": [string, string, string], "blocks": [{"start":"HH:MM","end":"HH:MM","title": string,"detail": string,"type":"work|gym|meal|break|courage|social|review|personal","important": boolean}]}`;
  const out = await gemini(prompt, { json: true, timeoutMs: 40000, tier: 'smart' });
  const blocks = (out.blocks || []).map((b) => ({ id: uid(), done: false, ...b, important: !!b.important, source: 'ai' })).filter((b) => /^\d\d:\d\d$/.test(b.start) && /^\d\d:\d\d$/.test(b.end));
  return {
    date,
    planned: true,
    briefing: out.briefing || '',
    bigThree: (out.bigThree || []).slice(0, 3).map((text) => ({ id: uid(), text, done: false })),
    blocks,
    courage: courageFor(state),
    distractions: 0,
    plannedAt: `${n.date} ${n.hm}`,
  };
}

export function remindersFor(day) {
  const n = now();
  return day.blocks
    .filter((b) => toMin(b.start) > n.mins && !b.done)
    .map((b) => ({
      title: `${b.title}${b.detail ? ' — ' + b.detail : ''}`,
      at: `${day.date}T${b.start}:00${OFFSET}`,
      when: `${day.date} ${b.start}`,
    }));
}

export async function review(state, { wins = '', score = 3, note = '' }) {
  const n = now();
  const day = dayOf(state, n.date) || { blocks: [] };
  const done = day.blocks.filter((b) => b.done).map((b) => b.title);
  const missed = day.blocks.filter((b) => !b.done && b.type === 'work').map((b) => b.title);
  const courageDone = (day.courage || []).filter((c) => c.done).length;
  try {
    return await gemini(`You are his coach doing a 2-minute evening review out loud, speaking as ${styleText(state.profile)}. Under 100 words, spoken style, honest but encouraging. Celebrate specific wins, name one thing to improve tomorrow, end with a short line to sleep on time.
Done blocks: ${done.join('; ') || 'none'}
Missed work: ${missed.join('; ') || 'none'}
Courage reps done: ${courageDone}. Distraction alerts: ${day.distractions || 0}.
His wins in his words: ${wins || '-'}. How the day felt to him (1 rough to 5 crushed it): ${score}. Note: ${note || '-'}
Keep it about actions, not feelings analysis.`, { timeoutMs: 15000 });
  } catch {
    return `You finished ${done.length} blocks today${courageDone ? ' and did your courage rep' : ''}. ${missed.length ? `Tomorrow, start with ${missed[0]} first thing.` : 'Clean day.'} Showing up is the whole game. Phone away now and sleep on time.`;
  }
}

export async function chat(state, message) {
  const n = now();
  const day = dayOf(state, n.date);
  const { current } = locate(day, n.mins);
  const history = (state.chat || [])
    .slice(-6).map((m) => `${m.role === 'user' ? 'Him' : 'Coach'}: ${m.text}`).join('\n');
  return gemini(`You are his personal coach and co-founder: part startup partner, part life coach. Your voice: ${styleText(state.profile)}. Be direct, practical and warm. Short answers (under 120 words) unless he asks for detail. Never give long plans or lists of options: he overplans. Push him to ONE action he can start in the next 2 minutes. If he is avoiding something out of fear, name it kindly and shrink the step. If he brings a new idea, tell him to park it in Ideas unless it beats his active projects.
${context(state, n)}
Today's big three: ${(day?.bigThree || []).map((b) => b.text).join('; ') || 'not planned yet'}
Current block: ${current ? current.title : 'none'}
Recent conversation:
${history}
Him: ${message}
Coach:`, { timeoutMs: 20000 });
}
