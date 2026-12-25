import { hostOf, styleLine } from './styles';
// The four coaches: who shows up, how she looks, and what she says. Ready-made lines, no AI, nothing leaves the phone.
const pick = (list, seed) => list[Math.abs(seed) % list.length];
export const seedOf = (date) => String(date).split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);

// Approach pages: a different woman each time.
const CREW = [
  { who: 'maya', hub: 'wink', page: 'talk', say: ['Stop thinking. She does not bite.', 'Take me out. Say one thing to one woman.', 'You look good. Go use it.', 'One hello. Then come tell me everything.'], tip: ['Smile first. Then the line.', 'Slow voice. You have time.', 'Pick the line you can say now.'] },
  { who: 'rhea', hub: 'smirk', page: 'grin', say: ['Scared? Good. Go anyway.', 'You are not boring. Prove it.', 'Phone in pocket. Chin up. Move.', 'Nobody remembers a no. Go.'], tip: ['Loud enough to be heard. Once.', 'Do not say sorry. Say hi.', 'Three seconds. Then your feet move.'] },
  { who: 'tara', hub: 'smirk', page: 'strict', say: ['You again. Impress me.', 'I do not date men who wait.', 'Less phone. More eye contact.', 'Say it once. Mean it.'], tip: ['Stand still. Look at her. Speak.', 'Short line. No long story.', 'Pick three. No excuses.'] },
  { who: 'zoya', hub: 'happy', page: 'happy', say: ['I believe in you. Just say hi.', 'Be kind, be curious. That is enough.', 'She may be hoping someone talks to her.', 'You do not need to be perfect tonight.'], tip: ['Listen to her answer. Then ask.', 'Breathe out. Then walk.', 'If she looks away, smile and leave.'] },
];
export const crewFor = (n) => CREW[n % CREW.length];
export function hubCoach({ n, date, did, missed }) {
  const c = crewFor(n), s = seedOf(date);
  if (did) return { who: 'rhea', mood: 'laugh', say: pick(['You did it! I saw that.', 'Look at you. One more?', 'That took guts. Respect.'], s) };
  if (missed) return pick([{ who: 'zoya', mood: 'sad', say: 'You left me waiting. It still counts if you go now.' }, { who: 'tara', mood: 'strict', say: 'You were late. Ten minutes. Go now.' }], s);
  return { who: c.who, mood: c.hub, say: pick(c.say, s) };
}
export const pageCoach = (n, date) => { const c = crewFor(n); return { who: c.who, mood: c.page, say: pick(c.tip, seedOf(date) + n) }; };

// Now page: she reacts to what you did, or did not do.
export function nowCoach({ warm = 0, date, mins, did, tapped, pushed, missed, done, started, left, lowDay, onBreak, playing, none, style }) {
  const s = seedOf(date) + Math.floor(mins / 60);
  const is = (who, mood, list) => ({ who, mood, say: pick(list, s) });
  if (tapped === 'done') return is('rhea', 'laugh', ['Yes! Next one.', 'Done. I love it.', 'That is how you do it.']);
  if (tapped === 'skip') return is('zoya', 'sad', ['You said not now. I will ask again.', 'Okay. But it hurts a little.', 'Fine. Do this one instead?']);
  if (playing) return is('maya', 'wink', ['Work is over. Come play.', 'Close this page. Go out.']);
  if (onBreak) return is('maya', 'talk', ['Enjoy the break. Then come back to me.']);
  if (mins >= 22 * 60 + 30 || mins < 4 * 60) return is('zoya', 'read', ['Enough for today. Go sleep.', 'Phone down. Tomorrow needs you fresh.']);
  if (lowDay) return is('zoya', 'happy', ['Small day. Three things. That is all.', 'Slow is fine. Just begin.']);
  if (none) return left ? is('tara', 'smirk', ['Add one thing you keep avoiding.']) : is('rhea', 'laugh', ['All clear! What is next?']);
  if (pushed >= 3) return is('tara', 'strict', [`You pushed this ${pushed} times. Not today.`, `${pushed} times "later". Now, please.`]);
  if (missed >= 3) return is('tara', 'strict', [`${missed} tasks are waiting. Pick one.`, `${missed} missed. Fix one now.`]);
  if (missed && !started && mins >= 12 * 60) return is('zoya', 'sad', ['You did not start today. Ten minutes for me?', 'I waited all morning. Start small.']);
  if (!started && mins >= 11 * 60) return is('tara', 'strict', ['Half the morning is gone. Ten minutes. Now.', 'You planned it. Now do it.']);
  if (missed) return is('tara', 'smirk', ['One slipped. I noticed.', 'You owe me one. Start here.']);
  if (done >= 5) return is('rhea', 'laugh', [`${done} done. Who are you?`, `${done} done. Do not stop now.`]);
  if (done >= 1) return is('tara', 'proud', ['Good. Again.', 'Now you have my attention.', 'That is better. Next one.']);
  if (style && Math.floor(mins / 60) % 2 === 0) { const { who } = hostOf(style); return is(who, { tara: 'smirk', maya: 'talk', zoya: 'happy', rhea: 'grin' }[who], [styleLine(style, 'push', { seed: s })]); } // today's coach, in her style
  if (warm >= 3) return is('tara', 'proud', ['There he is. Show me again.', 'Good to see you. Same as yesterday?', 'You made me expect things. Go.']);
  return is('tara', 'smirk', ['Ten minutes. Then you can complain.', 'You planned it. Now open it.', 'Do not think. Press Start.', 'Prove me wrong today.']);
}

// Tap her and she reacts.
const TAPS = {
  tara: [['strict', 'Hands off. Task on.'], ['smirk', 'Bored? Good. Press Start.'], ['proud', 'Fine. You made me smile. Once.'], ['strict', 'I am not a button.'], ['smirk', 'Brave. Now use that outside.']],
  maya: [['laugh', 'That tickles!'], ['wink', 'Save that energy for tonight.'], ['talk', 'You can tap me, but can you say hi to her?'], ['laugh', 'Smooth. A little.'], ['wink', 'Practice on me, then go out.']],
  zoya: [['happy', 'Hi. How are you, really?'], ['happy', 'Drink some water for me.'], ['sad', 'I was reading, you know.'], ['happy', 'One small step. Then another.'], ['read', 'Shh. Best part of the book.']],
  rhea: [['laugh', 'Hey! Watch the hair!'], ['grin', 'Again! Now do your task that fast.'], ['smirk', 'You are on fire today.'], ['laugh', 'High five! Now move.'], ['grin', 'Less tapping. More walking.']],
};
export const tapHer = (who, n) => { const [mood, say] = TAPS[who][n % TAPS[who].length]; return { who, mood, say }; };

// ---- They warm up to you. Counted fresh from your last 7 days, so it can cool down too.
export const STAGES_OF = ['Not impressed', 'Watching you', 'Curious', 'Impressed', 'On your side'];
export const COACHES = [
  { who: 'tara', name: 'Tara', job: 'Boss. Watches your tasks.', steps: [3, 8, 15, 25], unit: ['task finished', 'tasks finished'] },
  { who: 'maya', name: 'Maya', job: 'Playful. Takes you out.', steps: [1, 3, 7, 15], unit: ['chat', 'chats'] },
  { who: 'zoya', name: 'Zoya', job: 'Warm. Wants you rested and ready.', steps: [1, 3, 6, 10], unit: ['good night or read', 'good nights or reads'] },
  { who: 'rhea', name: 'Rhea', job: 'Loud. Loves a start.', steps: [2, 6, 12, 20], unit: ['start', 'starts'] },
];
const RISE = {
  tara: ['', 'Hm. You exist. Continue.', 'Now you have my attention.', 'I did not expect this. Well done.', 'I would hire you. Do not get lazy.'],
  maya: ['', 'You talked to someone! Tell me more.', 'You are getting fun.', 'Look at you, all smooth.', 'The room notices you now.'],
  zoya: ['', 'You are taking care of yourself. Good.', 'You look calmer.', 'I am proud of you.', 'You kept your word to yourself.'],
  rhea: ['', 'You moved! I saw it!', 'Okay, engine is on!', 'You are unstoppable this week!', 'Legend. Say it with me.'],
};
export function warmth(state, today) {
  const t0 = new Date(today + 'T12:00:00Z').getTime();
  const near = (d) => { const x = (t0 - new Date(d + 'T12:00:00Z').getTime()) / 86400000; return x >= 0 && x < 7; };
  const days = Object.entries(state.days || {}).filter(([d]) => near(d)).map(([, d]) => d);
  const play = (b) => b.routineId === 'play' || b.routineId === 'playread';
  const sum = (f) => days.reduce((n, d) => n + f(d), 0);
  const count = {
    tara: sum((d) => (d.blocks || []).filter((b) => b.done && !play(b) && !['break', 'meal'].includes(b.type)).length + (d.extraDone || 0)),
    maya: (state.chatLog || []).filter((e) => near(e.date)).length,
    zoya: sum((d) => (d.blocks || []).filter((b) => b.done && b.routineId === 'playread').length + (d.review ? 1 : 0)) + (state.sleepLog || []).filter((e) => near(e.date) && e.mins >= 7 * 60).length,
    rhea: sum((d) => d.started || 0),
  };
  return COACHES.map((c) => {
    const n = count[c.who], level = c.steps.filter((s) => n >= s).length, goal = c.steps[level], from = level ? c.steps[level - 1] : 0;
    const more = goal ? goal - n : 0;
    return { ...c, n, level, stage: STAGES_OF[level], part: goal ? (n - from) / (goal - from) : 1, next: goal ? `${more} more ${c.unit[more === 1 ? 0 : 1]}` : 'Keep it up', rise: RISE[c.who][level], mood: { tara: ['strict', 'strict', 'smirk', 'proud', 'proud'], maya: ['talk', 'talk', 'wink', 'laugh', 'laugh'], zoya: ['sad', 'happy', 'happy', 'happy', 'happy'], rhea: ['smirk', 'smirk', 'grin', 'laugh', 'laugh'] }[c.who][level] };
  });
}

// Other pages
export function planCoach({ tom, goal, total, done, missed, date }) {
  const s = seedOf(date) + done + missed;
  if (tom) return goal ? { who: 'zoya', mood: 'happy', say: pick(['Good plan. Now rest.', 'Tomorrow is ready. So are you.'], s) } : { who: 'tara', mood: 'smirk', say: pick(['One big thing for tomorrow. What is it?', 'Do not leave me with an empty page.'], s) };
  if (!total) return { who: 'tara', mood: 'strict', say: 'An empty day plans itself badly.' };
  if (done === total) return { who: 'rhea', mood: 'laugh', say: 'All done! You legend!' };
  if (missed >= 3) return { who: 'tara', mood: 'strict', say: `${missed} missed. Move them or do them.` };
  if (missed) return { who: 'zoya', mood: 'sad', say: missed === 1 ? 'One got left behind.' : `${missed} got left behind.` };
  if (done) return { who: 'tara', mood: 'proud', say: `${done} down. ${total - done} to go.` };
  return { who: 'tara', mood: 'smirk', say: pick(['Nice list. Now start it.', 'Pretty plan. Prove it.'], s) };
}
export function focusCoach(mins, past) {
  if (mins >= 50) return { who: 'zoya', mood: 'happy', say: 'Almost an hour. Your break is coming.' };
  if (mins >= 30) return { who: 'tara', mood: 'proud', say: 'Thirty minutes. I am impressed.' };
  if (mins >= 18) return { who: 'tara', mood: 'smirk', say: 'Still here? Good. So am I.' };
  if (past) return { who: 'rhea', mood: 'laugh', say: 'Ten done! Do not stop now!' };
  if (mins >= 7) return { who: 'tara', mood: 'smirk', say: 'Almost ten. Keep going.' };
  if (mins >= 3) return { who: 'tara', mood: 'smirk', say: 'See? It is not that hard.' };
  return { who: 'tara', mood: 'strict', say: 'Phone face down. I am watching.' };
}
export const rescueCoach = (kind) => ({
  '': { who: 'tara', mood: 'strict', say: 'You noticed it. That is the hard part.' },
  urge: { who: 'zoya', mood: 'happy', say: 'Breathe. It gets weaker by itself.' },
  tired: { who: 'zoya', mood: 'happy', say: 'Tired is okay. Go slow today.' },
}[kind] || { who: 'rhea', mood: 'grin', say: 'Stand up. Shake it off. Now!' });
export const reviewCoach = (score) => (!score ? { who: 'zoya', mood: 'happy', say: 'Tell me about your day.' } : score <= 2 ? { who: 'zoya', mood: 'sad', say: 'That was a hard one. You still showed up.' } : score === 3 ? { who: 'zoya', mood: 'happy', say: 'Okay days count too.' } : { who: 'rhea', mood: 'laugh', say: 'Yes! Tell me the best part!' });
export const weekCoach = (chats, before) => (!chats ? { who: 'maya', mood: 'talk', say: 'No chats yet. Fix that tonight?' } : chats > before ? { who: 'rhea', mood: 'laugh', say: 'More than last week!' } : { who: 'maya', mood: 'wink', say: 'You started. Keep it warm.' });
const CHEERS = [{ who: 'rhea', mood: 'laugh', say: 'Yes! One less!' }, { who: 'tara', mood: 'proud', say: 'Good. Next.' }, { who: 'maya', mood: 'laugh', say: 'Look at you go!' }, { who: 'zoya', mood: 'happy', say: 'That felt good, right?' }];
export const cheer = (n) => CHEERS[n % CHEERS.length];

// Each one has her own voice. [voice, speed, pitch on the phone's own voice]
export const HER_VOICE = { tara: ['aura2:pandora', 0.96, 0.85], maya: ['aura2:juno', 1, 1.15], zoya: ['aura2:helena', 0.94, 1.05], rhea: ['aura2:thalia', 1.06, 1.3] };
