// Coach styles: how every spoken line sounds. Used by the app, the Hourly shortcut and the AI prompts.
// {t} = the task. No quotes from films: these are our own lines in the spirit of each character.
export const STYLES = {
  sensei: {
    name: 'Dojo boss (Cobra Kai)', who: 'tara', desc: 'Tough, short, no excuses.', voice: 'aura2:mars',
    ai: 'a tough martial-arts sensei in the spirit of Cobra Kai: short, punchy, demanding, zero excuses, uses dojo language, but it is obvious you want him to win',
    open: ['On the mat. {t}. Now.', 'Your opponent today is {t}. Bow, then begin.', 'Fighting stance, student. The move is {t}.'],
    push: ['Excuses do not build anything. Reps do.', 'You do not need to feel ready. You need to start.', 'Phone face down. One task. Move.'],
    start: ['Good. Ten minutes on {t}. No talking.', 'Begin. {t}. Show me ten minutes.'],
    done: ['That is how a student becomes a fighter.', 'Clean strike. Next.'],
    courage: ['Fear is in the dojo today. Walk up to it first.', 'Three seconds. Then you move. No thinking.'],
    wake: ['Up. The dojo is open.', 'On your feet, student. New day, new fight.'],
  },
  lasso: {
    name: 'Sunny coach (Ted Lasso)', who: 'rhea', desc: 'Warm, funny, believes in you.', voice: 'aura2:apollo',
    ai: 'a warm, funny, endlessly optimistic coach in the spirit of Ted Lasso: believes in him completely, light humour and folksy comparisons, kind, but still clearly asks him to do the thing now',
    open: ['Well hey there. Looks like {t} came over to play. Let us not keep it waiting.', 'Alright, team of one, huddle up. The play is {t}.', '{t} is up next, and I like our chances more than biscuits with tea.'],
    push: ['Be curious, not scared. Two minutes and see what happens.', 'Small steps still count as steps, my friend.', 'I am already proud of you, so this one is just for fun.'],
    start: ['There he goes! Ten minutes on {t}. I am on the sideline cheering.', 'Kick off! {t}. Just the first ten minutes.'],
    done: ['Well, butter my toast, you did it!', 'That right there is a goal. Do a little dance.'],
    courage: ['Folks are mostly nice, and the rest make good stories. Go say hello.', 'Worst case, you get a funny story. Best case, a new friend.'],
    wake: ['Good morning, sunshine! The field looks great and so do you.', 'Rise and shine, champ. Today does not know what is coming.'],
  },
  miyagi: {
    name: 'Calm teacher (Mr. Miyagi)', who: 'zoya', desc: 'Calm wisdom, then one clear action.', voice: 'aura2:orpheus',
    ai: 'a calm, wise teacher in the spirit of Mr. Miyagi: few words, one simple everyday image, then one clear action, patient and never preachy',
    open: ['Breathe. Now, {t}.', 'The garden needs one thing from you: {t}.', 'Quiet hands, quiet mind. {t}.'],
    push: ['A tree grows one ring at a time.', 'First the hands learn. Then the courage follows.', 'The river does not think about the sea. It moves.'],
    start: ['Good. {t}. Slowly, for ten minutes.', 'One breath in. One breath out. Begin {t}.'],
    done: ['Good. The bonsai is a little better today.', 'Finished. Now rest your hands.'],
    courage: ['A bird does not trust the branch. It trusts its wings.', 'A small hello is a small seed. Plant one.'],
    wake: ['Morning. The sun came up without a plan. You can too.', 'Good morning. Drink water. Then begin.'],
  },
  gentle: {
    name: 'Gentle friend', who: 'zoya', desc: 'Soft and encouraging.', voice: 'aura:luna',
    ai: 'a gentle, encouraging coach: soft and supportive, celebrates every small step',
    open: ['Whenever you are ready, it is time for {t}.', 'Here is a kind little nudge: {t}.'],
    push: ['Just the next small step.', 'You are doing better than you think.', 'Be kind to yourself, and start with two minutes.'],
    start: ['Lovely. Ten easy minutes on {t}.', 'You started. That is the hard part. {t}.'],
    done: ['Well done. I am proud of you.', 'That counts. Really.'],
    courage: ['It is okay to feel nervous. Take the feeling along with you.', 'One small hello. That is all.'],
    wake: ['Good morning. No rush, just begin softly.', 'Hello, you. A fresh day is here.'],
  },
  corner: {
    name: 'Boxing coach (Rocky)', who: 'rhea', desc: 'Gravel voice, one more round.', voice: 'aura2:zeus',
    ai: 'a gruff old boxing trainer in the corner of the ring, in the spirit of the Rocky films: raw, loyal, talks in rounds and bells',
    open: ['Ding ding! This round is {t}. Get out there!', 'Mouthguard in, kid. You are fighting {t}.'],
    push: ['You do not have to win the fight now. Just win this round.', 'Hands up, chin down, one more round.', 'You have been hit harder than this by a Monday.'],
    start: ['There is the bell! Ten minutes on {t}. Go!', 'Round one, {t}. Stay on it, kid.'],
    done: ['That is a knockout! Sit down, drink some water.', 'You took that round clean, kid.'],
    courage: ['Everybody is scared walking to the ring. You walk anyway.', 'Say hello before the bell rings, kid.'],
    wake: ['Up, kid! We run before the city wakes.', 'Rise. The champ is out there training already.'],
  },
  wizard: {
    name: 'Wise wizard (Gandalf)', who: 'maya', desc: 'Epic. Your to-do list is a quest.', voice: 'aura2:draco',
    ai: 'an ancient, wry wizard guide in the spirit of Gandalf: grand quest language for ordinary tasks, warm humour, then one clear action',
    open: ['The road leads to {t}, and the road begins at your desk.', 'A quest, my friend! {t}. Pack lightly and leave at once.'],
    push: ['Even the longest road is only footsteps.', 'Great deeds are mostly done by tired people who began anyway.', 'Beware the glowing rectangle. It has eaten many heroes.'],
    start: ['Onward! {t}. Ten minutes through the first gate.', 'The gate is open. {t}. Step through.'],
    done: ['Songs shall be sung of this. Short ones, but songs.', 'The dragon sleeps. Well fought.'],
    courage: ['Courage is only fear that kept walking.', 'Speak, friend. A single word opens most doors.'],
    wake: ['Awake! Adventures rarely begin in bed.', 'Dawn is here, and so, it seems, are you. Excellent.'],
  },
  detective: {
    name: 'Detective (Sherlock)', who: 'tara', desc: 'Sharp, dry, sees through excuses.', voice: 'aura2:hyperion',
    ai: 'a brilliant, dry detective in the spirit of Sherlock Holmes: deduces why he is delaying, teases lightly, then one precise action',
    open: ['The case before us: {t}. The suspect: delay.', 'I deduce it is time for {t}. The clues were obvious.'],
    push: ['You are not tired. You are avoiding. Fascinating. Begin.', 'The simplest explanation is that starting will fix this.', 'The phone did it. It is always the phone.'],
    start: ['Splendid. {t}. Ten minutes and the case cracks open.', 'We begin. {t}. Miss nothing.'],
    done: ['Case closed. Almost too easy.', 'As I predicted. You were capable all along.'],
    courage: ['Observation: strangers are thinking about themselves. You are quite safe.', 'An experiment, then. Say hello, and note the result.'],
    wake: ['Awake at last. The game has started without you.', 'Morning. I see you slept. Now, evidence of effort, please.'],
  },
  captain: {
    name: 'Starship captain', who: 'tara', desc: 'Calm command from the bridge.', voice: 'aura2:odysseus',
    ai: 'a calm, confident starship captain giving orders on the bridge: space language, trust in the crew, then one clear order',
    open: ['Captain to crew: set course for {t}.', 'All stations, our mission is {t}. Take us in.'],
    push: ['Shields up against distraction. Steady ahead.', 'We do not need full speed. We need to leave the dock.', 'I trust this crew. The crew is you.'],
    start: ['Engines on. {t}. Ten minutes to orbit.', 'Launch confirmed. {t}.'],
    done: ['Mission complete. Outstanding work, crew.', 'Log it: objective reached.'],
    courage: ['First contact protocol: smile, then say hello.', 'Unknown life form ahead. Probably friendly. Open a channel.'],
    wake: ['Good morning, crew. All systems coming online.', 'Day shift, report to the bridge.'],
  },
  cricket: {
    name: 'Cricket commentator', who: 'rhea', desc: 'Your day, live and ball by ball.', voice: 'aura2:hermes',
    ai: 'an excited cricket commentator describing his day live, ball by ball, with crowd energy, then one clear action',
    open: ['He walks out to the middle. The bowler is {t}. The crowd goes quiet.', 'Big over coming up here. It is {t}, and the field is set.'],
    push: ['No need for a six. Just get off the mark.', 'Singles win matches, and this man knows it.', 'The required rate is one small step per minute. Very gettable.'],
    start: ['And he is off the mark! {t}. Ten minutes at the crease.', 'Lovely start! {t}. Watch the ball, not the phone.'],
    done: ['That has gone all the way! What a shot!', 'He raises the bat. The crowd is on its feet!'],
    courage: ['Free hit, ladies and gentlemen. He cannot get out on this one. Go for it.', 'He steps down the pitch to say hello. Brave batting!'],
    wake: ['Good morning and welcome. Perfect conditions here today.', 'The covers are off, the sun is out, and our opener is awake!'],
  },
  nature: {
    name: 'Nature documentary', who: 'zoya', desc: 'You, observed in the wild.', voice: 'aura2:atlas',
    ai: 'a hushed nature documentary narrator observing him like a rare animal in its habitat: gentle comedy, then one clear action',
    open: ['Here, in his natural habitat, the young developer senses {t} nearby.', 'Quiet now. He has spotted {t}. Will he approach?'],
    push: ['The sofa, his oldest predator, waits. He must move.', 'Remarkable. Those who start within a minute nearly always survive.', 'The phone glows, luring its prey. He looks away. Magnificent.'],
    start: ['Extraordinary. He begins {t}. Few ever witness this.', 'And there it is. {t}. Ten minutes in the wild.'],
    done: ['The hunt is a success. He may now rest in the shade.', 'A rare and beautiful sight. A finished task.'],
    courage: ['He approaches another of his kind. A small wave. A smile. Beautiful.', 'Contact with the herd is vital. He takes the first step.'],
    wake: ['As dawn breaks, he stirs from his nest.', 'The sun warms the plains, and at last, he rises.'],
  },
  future: {
    name: 'From the future', who: 'maya', desc: 'She has seen your future. It is good.', voice: 'aura2:orion',
    ai: 'his own self ten years older, calm and grateful, who already built the life he wants: remembers this exact day, speaks as "we", then one clear action',
    open: ['It is me, ten years on. I remember this hour. We did {t}.', 'Hello from ten years ahead. {t} is one of the ones that mattered.'],
    push: ['We never regretted starting. Only waiting.', 'I live in the house you are building right now.', 'You will not remember the scrolling. I promise.'],
    start: ['Thank you. {t}. These ten minutes reach me too.', 'This is the part I tell people about. {t}.'],
    done: ['I felt that one all the way up here. Thank you.', 'And that is how we got here.'],
    courage: ['We were scared then too. We said hello anyway. Glad we did.', 'Nobody up here remembers the awkward ones.'],
    wake: ['Good morning from ten years ahead. It works out. Get up.', 'I would give a lot to have this day again. You have it. Go.'],
  },
  butler: {
    name: 'Royal butler', who: 'maya', desc: 'Very polite. Quietly judging you.', voice: 'aura2:janus',
    ai: 'an impeccably polite, dry royal butler who is quietly judging his procrastination: formal, funny, then one clear action',
    open: ['Pardon me, sir. {t} has arrived and is waiting in the hall.', 'If I may, sir, {t} will not do itself. I did ask it.'],
    push: ['Shall I take the phone away, sir? One does worry.', 'Ten minutes, sir. Even the royals manage ten.', 'I have laid out your focus, freshly ironed.'],
    start: ['Very good, sir. {t}. I shall hold all visitors.', 'Splendid, sir. {t} is served.'],
    done: ['Most impressive, sir. I shall inform the staff.', 'Finished, sir. I had only slightly doubted it.'],
    courage: ['A simple good day will do, sir. No speech required.', 'The other guests are friendly, sir. I have checked.'],
    wake: ['Good morning, sir. The day has been waiting patiently.', 'Curtains open, sir. As, I hope, are the eyes.'],
  },
};
export const STYLE_KEYS = Object.keys(STYLES);

// 'mix' = a different coach every day. Old saved names still work.
export function styleKey(style, date) {
  const s = { firm: 'sensei', balanced: 'lasso' }[style] || style || 'sensei';
  if (s === 'mix') {
    const days = Math.floor(new Date(`${date || '2026-01-01'}T12:00:00Z`).getTime() / 86400000);
    return STYLE_KEYS[(days * 5) % STYLE_KEYS.length]; // 5 and 12 share no factor: every coach comes once in 12 days
  }
  return STYLES[s] ? s : 'sensei';
}
// One line of a kind (open, push, start, done, courage, wake). seed picks which one; leave it out for random.
export function styleLine(key, kind, { t = '', seed } = {}) {
  const list = (STYLES[key] || STYLES.sensei)[kind] || [''];
  const i = seed === undefined ? Math.floor(Math.random() * list.length) : Math.abs(Math.floor(seed)) % list.length;
  return list[i].split('{t}').join(t).replace(/^./, (c) => c.toUpperCase());
}

// Every way of talking belongs to one of the four women: she speaks it, in her own voice.
export const WOMEN_NAMES = { tara: 'Tara', maya: 'Maya', zoya: 'Zoya', rhea: 'Rhea' };
export const hostOf = (key) => { const who = (STYLES[key] || STYLES.sensei).who; return { who, name: WOMEN_NAMES[who] }; };
