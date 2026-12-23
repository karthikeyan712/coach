// The coaching brain: time helpers, what-to-do-now logic, spoken lines, and Gemini prompts.
import { gemini } from './gemini';
import { STYLES, styleKey as keyOf, styleLine } from './styles';
import { DAY_START, MAX_TASK, toMin, hmOf, fitBlocks } from './goals';
export { DAY_START, toMin, hmOf, fitBlocks };
import { COURAGE, LADDER, missionOf } from './courage';

export const TZ = process.env.COACH_TZ || 'Asia/Kolkata';
const OFFSET = process.env.COACH_TZ_OFFSET || '+05:30';

// A day runs from 4 AM to 4 AM: at 1 AM it is still "today" until you sleep. Minutes keep counting (1 AM = 25:00).
export function now(d = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'long',
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  const hour = p.hour === '24' ? '00' : p.hour;
  const real = `${p.year}-${p.month}-${p.day}`;
  const mins = +hour * 60 + +p.minute;
  const late = mins < DAY_START;
  const date = late ? addDays(real, -1) : real;
  return { date, hm: `${hour}:${p.minute}`, mins: late ? mins + 1440 : mins, weekday: WEEKDAYS[weekdayIdx(date)] };
}

export function addDays(date, n) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const weekdayIdx = (date) => new Date(date + 'T12:00:00Z').getUTCDay();
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// Asleep = you tapped "Going to sleep" and haven't opened the app since. Everything stays off until you do.
export const isAsleep = (state) => !!state.sleeping?.at;
export const isQuiet = (state) => isAsleep(state) || !!state.settings?.quiet && (!state.settings.quietUntil || Date.now() < state.settings.quietUntil);

// Put fixed-routine tasks into a day (if not already there or deleted for that day). Returns true if changed.
export function materialize(state, date) {
  const existing = state.days[date];
  const day = existing || { date, blocks: [], courage: [], bigThree: [], briefing: '', distractions: 0 };
  const skip = day.skipRoutines || [];
  let changed = !existing;
  // Meals, breaks and AI courage blocks are not planned any more: clear old ones out.
  const lean = day.blocks.filter((b) => b.done || b.asked || b.source !== 'ai' || !(['meal', 'break', 'courage'].includes(b.type) || isFluff(b)));
  if (lean.length !== day.blocks.length) { day.blocks = lean; changed = true; }
  // Tasks the AI made up by itself (you never said them and they aren't in your list): not allowed any more, clear them out.
  const mine = new Set((state.inbox || []).map((t) => t.text.trim().toLowerCase()));
  const own = day.blocks.filter((b) => !(b.source === 'ai' && !b.done && b.asked === false && !b.from && !b.important && ['work', 'social'].includes(b.type) && !mine.has(b.title.trim().toLowerCase())));
  if (own.length !== day.blocks.length) { day.blocks = own; changed = true; }
  // A goal step finished on another day doesn't need its copy here.
  const doneOnce = new Set((state.goalTasks || []).filter((t) => t.done && !t.perWeek).map((t) => t.id));
  const still = day.blocks.filter((b) => b.done || !doneOnce.has(b.goalTaskId));
  if (still.length !== day.blocks.length) { day.blocks = still; changed = true; }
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

// Things you do anyway and don't need a coach for. Kept only if you asked for them yourself.
const FLUFF = /^(have |eat |take (a )?|quick |healthy |light )?(morning routine|get(ting)? ready|wake up|breakfast|brunch|lunch|dinner|snack|meal|(mid[- ]?(morning|day|afternoon)|recharge|short|coffee|tea|lunch|evening|afternoon|screen)( \w+)? break|break|recharge)\b(?! down)/i;
export function isFluff(b, asked = '') {
  const m = FLUFF.exec(b.title || '');
  if (!m) return false;
  return !asked.toLowerCase().includes((m[3] || '').toLowerCase().trim() || '\n');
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
  return Math.max(0, Math.min(MAX_TASK, Math.round((at - focus.startedAt) / 60000)));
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
  const open = { sensei: 'Caught it. Good. Now act.', lasso: 'Hey, you noticed. That is the hard part, friend.', miyagi: 'You saw the wave. Now step out of it.', gentle: 'Well done for noticing. No guilt.' }[styleKey(state.profile)] || 'Good catch. You noticed.';
  return `${open} ${base}${end}`;
}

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

export const styleKey = (p, date) => keyOf(p?.style, date || now().date);
const styleText = (p) => STYLES[styleKey(p)].ai;

export const COURAGE_LADDER = LADDER;

export function courageFor(state) {
  const lvl = Math.min(Math.max(state.courageLevel || 1, 1), COURAGE.length);
  const i = Math.floor(Date.now() / 86400000) % COURAGE[lvl - 1].length; // a different one each day
  return [{ id: uid(), lvl, i, text: COURAGE[lvl - 1][i].text, done: false }];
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
  const seed = Math.floor(mins / 20);
  // Every fourth slot is your own reason, the rest are the coach's.
  if (mission && seed % 4 === 3) return `Remember why: ${mission}.`;
  return styleLine(styleKey(state.profile), 'push', { seed });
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
    s = `It's ${spokenTime(n.hm)}. ${styleLine(styleKey(state.profile), 'open', { t: current.title, seed: Math.floor(n.mins / 20) })}${current.detail ? ` Start with: ${current.detail}.` : ''}`;
  } else if (current && current.done) {
    s = `You already finished ${current.title}. Good work.${next ? ` Next up at ${spokenTime(next.start)}: ${next.title}. Use the gap to clear one small task, not your phone.` : ''}`;
  } else if (next) {
    s = `It's ${spokenTime(n.hm)}. Free slot until ${spokenTime(next.start)}, then ${next.title}. Do one small task from your list now.`;
  } else if (last && n.mins >= toMin(last.end)) {
    const done = day.blocks.filter((b) => b.done).length;
    return `Day's done, ${name}. You finished ${done} of ${day.blocks.length} tasks. Open Coach for your 2-minute review, tell it tomorrow's goal, then tap Going to sleep and put the phone down.`;
  } else {
    s = `It's ${spokenTime(n.hm)}. Check Coach for your next move.`;
  }
  if (!(day.started > 0) && n.mins >= 11 * 60 && n.mins < 21 * 60) s += ` You haven't started anything yet today. Open Coach and tap Start. Ten minutes, that's all.`;
  const missed = day.blocks.filter((b) => b.important && !b.done && toMin(b.end) <= n.mins);
  if (missed.length) s += ` Don't skip this one: ${missed[0].title} is still not done. Fit it in before the day ends.`;
  const courageLeft = (day.courage || []).filter((c) => !c.done);
  if (courageLeft.length && !courageLeft[0].froze && n.mins >= 14 * 60 && n.mins < 20 * 60) s += ` Courage rep still pending: ${courageLeft[0].text.replace(/[.!?]?$/, '.')}`;
  return `${s} ${pushLine(state, n.mins)}`;
}

// Your real hours, from the last nights you logged (falls back to 7:00 and 23:00).
export function usualHours(state) {
  const log = (state.sleepLog || []).slice(-7);
  const avg = (list, dflt) => (list.length ? hmOf(Math.round(list.reduce((x, y) => x + y, 0) / list.length / 5) * 5) : dflt);
  return {
    wake: avg(log.filter((e) => e.woke).map((e) => toMin(e.woke)), state.profile.wake || '07:00'),
    sleep: avg(log.filter((e) => e.slept).map((e) => { const m = toMin(e.slept); return m < 720 ? m + 1440 : m; }), state.profile.sleep || '23:00'),
  };
}

// What you hear in the morning: the coach's greeting, tomorrow's goal you set last night, and the first task. No AI.
export function morningLine(state, date = now().date) {
  const day = state.days[date] || { blocks: [] };
  const open = (day.blocks || []).filter((b) => !b.done && !SKIP_TYPES.includes(b.type)).sort((a, b) => toMin(a.start) - toMin(b.start));
  const must = open.filter((b) => b.important).slice(0, 3).map((b) => b.title);
  const parts = [styleLine(styleKey(state.profile, date), 'wake', { seed: weekdayIdx(date) })];
  if (day.goal) parts.push(`Today's goal: ${day.goal.replace(/[.!?]?$/, '.')}`);
  if (must.length) parts.push(`Must do: ${must.join(', ')}.`);
  parts.push(open[0] ? `First up at ${spokenTime(open[0].start)}: ${open[0].title}.` : 'Nothing is planned yet. Pick one thing and give it ten minutes.');
  return parts.join(' ');
}

// Only what the AI needs. Never sent: name, mission, notes, goals (those go only when you tap "Make steps"), distraction details, ideas.
function context(state, n) {
  const p = state.profile;
  const projects = (p.projects || []).map((x) => x.trim()).filter(Boolean);
  const { wake, sleep } = usualHours(state);
  const inbox = state.inbox.filter((t) => !t.done).slice(0, 15).map((t) => `- ${t.important ? '[MUST DO] ' : ''}${t.text}`).join('\n') || '(empty)';
  return `He works alone from home and his main struggle is starting tasks (he plans a lot, then delays).
Active projects: ${projects.join('; ') || '(not set)'}
Usually wakes ${wake}, sleeps ${sleep}.
Speak as ${styleText(p)}.
Open tasks:
${inbox}
Today is ${n.weekday} ${n.date}, current time ${n.hm}.`;
}

export async function planDay(state, extra = '', opts = {}) {
  const n = now();
  const date = opts.date || n.date;
  const isToday = date === n.date;
  const hours = usualHours(state);
  const bed = Math.max(toMin(hours.sleep), 22 * 60);
  const startFrom = isToday ? n.mins : toMin(hours.wake) + 30;
  const yesterday = Object.keys(state.days).filter((d) => d < date).sort().pop();
  const carry = yesterday ? (state.days[yesterday].blocks || []).filter((b) => !b.done && !b.routineId && !b.goalTaskId && (b.source !== 'ai' || b.asked || b.from) && (b.type === 'work' || b.important)).map((b) => (b.important ? '[MUST DO] ' : '') + b.title) : [];
  const keep = opts.keep || [];
  const dayName = `${WEEKDAYS[weekdayIdx(date)]} ${date}`;
  const prompt = `You are his personal coach. ${isToday ? 'Plan the rest of his day today.' : `Plan his day for ${dayName}.`}
${context(state, n)}
Unfinished work from the previous day: ${carry.join('; ') || 'none'}
Already fixed on this day (do not overlap, do not repeat): ${keep.map((b) => `${b.start}-${b.end} ${b.title}`).join('; ') || 'none'}
Added separately, do not include or repeat: ${(opts.goalTitles || []).join('; ') || 'none'}

WHAT HE SAYS HE WANTS TO DO (most important input): ${extra.trim() || '(nothing said)'}

Rules:
- EVERY thing he says he wants to do gets its own block, named in his words, with "asked": true. Never leave one out, never merge two. If he gives a time, use exactly that time.
- Only plan things he has to make himself do: work, gym or movement, errands, calls, social plans. NEVER add breakfast, lunch, dinner, morning routine, getting ready, breaks or recharge time. He handles those himself. Just leave free gaps of 15-45 minutes between blocks.
- NEVER invent a task. A block may only come from: something he says above ("from": "said"), a line in Open tasks or Unfinished work, same name ("from": "list"), or the fixed gym, review and wind-down blocks below ("from": "routine"). No ideas of your own, no extra work, no errands, no "prepare" or "research" steps. If he said little, the plan is short. An almost empty day is correct.
- From Open tasks, add at most 3, must-dos first.
- Schedule from ${hmOf(startFrom)} until ${hmOf(bed)}. 24h "HH:MM" times, two digits each, no overlaps, in order.
- No block is ever longer than 60 minutes; split bigger work. Work blocks are 30-60 minutes, each with ONE small first action in "detail" (e.g. "Open Canva and write the hook line"). No vague titles like "work on app".
- One gym or movement block, 60 minutes, unless one is already fixed.
- End with a 10 min "review" block called "Daily review", then a 20 min "personal" block called "Phone down, wind down".
- Anything marked [MUST DO] gets a block with "important": true. At most 3 important blocks unless he marked more. Everything else false.
- "dayGoal": the ONE main thing that would make this day a win, one short sentence, from what he said if he said anything.
- "briefing": what he hears out loud right after planning. Under 70 words, spoken style, in character. Name the must-dos. 12-hour times like "9 AM". No emojis, no markdown.

Return JSON only:
{"dayGoal": string, "briefing": string, "bigThree": [string], "blocks": [{"start":"HH:MM","end":"HH:MM","title": string,"detail": string,"type":"work|gym|social|review|personal","important": boolean,"asked": boolean,"from": "said|list|routine"}]}`;
  const out = await gemini(prompt, { json: true, timeoutMs: 28000, tier: 'smart' });
  const time = (x) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(x || '')); return m && +m[1] < 25 && +m[2] < 60 ? `${String(+m[1] % 24).padStart(2, '0')}:${m[2]}` : null; };
  const blocks = (Array.isArray(out.blocks) ? out.blocks : [])
    .map((b) => ({ id: uid(), title: String(b.title || '').trim(), detail: String(b.detail || ''), type: b.type || 'work', start: time(b.start), end: time(b.end), important: !!b.important, asked: !!b.asked || b.from === 'said', from: b.from, done: false, source: 'ai' }))
    .filter((b) => b.title && b.start && b.end && !(['meal', 'break', 'courage'].includes(b.type) && !b.asked) && !isFluff(b, extra))
    .filter((b) => b.asked || b.from === 'list' || ['gym', 'review', 'personal'].includes(b.type)); // anything else was made up
  for (const b of blocks) if (toMin(b.end) - toMin(b.start) > MAX_TASK) b.end = hmOf(toMin(b.start) + MAX_TASK);
  if (!blocks.length) throw new Error('The AI sent back an empty plan. Try once more.');
  return { date, planned: true, goal: String(out.dayGoal || '').trim(), briefing: out.briefing || '', bigThree: (out.bigThree || []).slice(0, 3).map((text) => ({ id: uid(), text: String(text), done: false })), blocks, from: startFrom, plannedAt: `${n.date} ${n.hm}` };
}

// No AI: turn what you said into tasks, one per line, comma or "and".
export function splitNotes(text) {
  return String(text || '').split(/\n|[.;,]+(?:\s|$)|\s(?:and then|then|and)\s/i)
    .map((x) => x.trim().replace(/^(so |ok(ay)? |also |first |tomorrow |today )*(i )?(want to|wanna|need to|have to|will|should|'ll|must)? ?/i, '').trim())
    .filter((x) => x.length > 2).slice(0, 8).map((x) => x[0].toUpperCase() + x.slice(1));
}

export function remindersFor(day) {
  const n = now();
  return day.blocks
    .filter((b) => toMin(b.start) > n.mins && !b.done)
    .map((b) => ({
      title: `${b.title}${b.detail ? ' — ' + b.detail : ''}`,
      at: `${toMin(b.start) >= 1440 ? addDays(day.date, 1) : day.date}T${b.start}:00${OFFSET}`,
      when: `${toMin(b.start) >= 1440 ? addDays(day.date, 1) : day.date} ${b.start}`,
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
