import { APPROACHES, fearChange } from './approach';
import { WORKED, WEEK_TARGET } from './play';

// Before going out: about two minutes. [title, what to do, seconds]
export const WARMUP = (line) => [
  ['Shake it off', 'Shake your hands, arms and shoulders. Look silly. Nobody sees you.', 15],
  ['Breathe out long', 'In through the nose. Then a slow breath out, longer than the breath in. Repeat.', 25],
  ['Wake up your voice', 'Hum low, then say your name three times: quiet, normal, big.', 20],
  ['Stand tall', 'Shoulders low, chin level, hands free. Now walk across the room slowly.', 20],
  ['Say your line', `Out loud, three times. Fast, slow, then with a smile: "${line.replace(/ \.\.\. /g, ' ')}"`, 25],
  ['Decide', 'One approach. That is all you owe today. More is a bonus.', 10],
];
export const PACK = ['Phone charged', 'Earphones', 'Mint', 'Clean shoes'];

// Good places to meet people. [name, when, why]
export const PLACES_OUT = [
  ['Church Street', 'Evenings', 'Bookshops, cafés and bars on one street. Start in a bookshop: "Is that any good?"'],
  ['Cubbon Park', 'Sunday morning', 'Dogs, readers and groups on the grass. Easy, relaxed talk.'],
  ['Indiranagar', 'After 7 PM', 'Bars and dessert places close together. Good for groups.'],
  ['Koramangala', 'After 5 PM', 'Cafés full of people working. Ask what they are working on.'],
  ['A mall or market', 'Any time', 'Many short chats, no pressure. Best for approaches 1 to 5.'],
  ['A class or event', 'Weekend', 'Pottery, dance, stand-up, a run club. You already have a topic.'],
];

// Two places close together. [name, first, then, say, tip]
export const DATES = [
  ['Books and coffee', 'Pick a book for each other in a Church Street bookshop, small budget', 'Coffee or a drink on the same street', 'I want to see which book you would pick for me. Saturday, 5 PM, Church Street?', 'Easy first date. You always have something to talk about.'],
  ['Art and a walk', 'Museum of Art & Photography, near Cubbon Park', 'A slow walk in the park, then coffee', 'Come and judge some art with me. Sunday, 4 PM?', 'Play: each of you picks the one you would steal.'],
  ['Old Bangalore breakfast', 'Dosa and filter coffee in Malleshwaram', 'Walk the old streets, then something sweet', 'You said you love food. Best dosa in the city, Saturday, 9 AM?', 'Cheap, fun, and morning dates have no pressure.'],
  ['Make something', 'A pottery or painting class, booked before', 'Dinner close by, with clay on your hands', 'I booked something where we will both be terrible. Saturday, 4 PM?', 'Laughing at your bad pot does the flirting for you.'],
  ['A play', 'A show at Ranga Shankara, JP Nagar', 'Late dinner or dessert, talk about it', 'There is a play on Friday, 7:30 PM. Come with me, and I buy dessert.', 'Good for date two. Be on time.'],
  ['Laugh first', 'A stand-up show in Indiranagar or Koramangala', 'A drink somewhere quiet, sit side by side', 'Comedy on Friday, 8 PM. I want to see what makes you laugh.', 'Do not sit in the front row. Unless you both dare.'],
];

const uniq = (l) => new Set(l).size;
// One week in numbers. from and to are dates, both included.
export function weekLook(state, from, to, prevFrom, prevTo) {
  const inside = (l, a, b) => (l || []).filter((e) => e.date >= a && e.date <= b);
  const chats = inside(state.chatLog, from, to), apps = inside(state.approach?.log, from, to).filter((e) => e.did);
  const count = {};
  for (const c of chats) if (c.worked && c.worked !== 'none') count[c.worked] = (count[c.worked] || 0) + 1;
  const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  const at = state.approach?.at || 0;
  const next = APPROACHES[Math.min(at, APPROACHES.length - 1)];
  const days = uniq(chats.map((c) => c.date));
  const cold = apps.filter((e) => e.her === 'cold').length, fear = apps.length ? apps.reduce((a, e) => a + (e.fear || 0), 0) / apps.length : 0;
  let tip;
  if (!chats.length) tip = 'Go out once, for 20 minutes. Say hi to one person. Only that.';
  else if (days < 3) tip = 'More days, not longer days. Short trips on three different days change you faster than one big night.';
  else if (apps.length && fear >= 3.5) tip = 'Still scary? Do two easy "hi"s before each real approach. The first one is always the worst.';
  else if (apps.length >= 3 && cold > apps.length / 2) tip = 'Pick people who look relaxed: standing, looking around, smiling. Skip headphones and fast walkers.';
  else if (top && top[0] === 'question') tip = 'Questions work for you. Now add one small story of your own each time.';
  else if (top && (top[0] === 'joke' || top[0] === 'tease')) tip = 'You make people laugh. Next, slow down once and ask how something felt.';
  else tip = `Approach ${Math.min(at + 1, APPROACHES.length)} is next: ${next.name.toLowerCase()}. Do it on your first day out.`;
  return {
    chats: chats.length, before: inside(state.chatLog, prevFrom, prevTo).length, days, target: WEEK_TARGET,
    passed: apps.filter((e) => e.passed).length, nos: cold, best: top ? WORKED.find((w) => w[0] === top[0])?.[1] : '',
    lines: [...new Set([...chats].reverse().map((c) => c.note).filter(Boolean))].slice(0, 3), fear: fearChange(state.approach?.log), tip,
  };
}
