// Play: the fun and social side. Plain data and rules, no AI. Nothing here is sent to Gemini.
// home = done alone at home. private = never shown on the lock screen or sent to the cloud voice.
export const PATH = [
  { name: 'Get ready', small: 'Say one opinion out loud, with one reason.', home: true, steps: [
    { text: 'Pick 5 things you love: a food, a film, a place in Bangalore, a song, a hobby. Say why, out loud.', say: 'I love it because...', tip: 'Knowing your own mind is half of good conversation.' },
    { text: 'Tell your funniest failure in 2 minutes. Record it once and listen.', say: 'So this one time, I completely messed up...', tip: 'Slow down before the funny part. Then pause.' },
    { text: 'Say the same line three ways: flat, excited, calm and slow.', say: 'I had the best night yesterday.', tip: 'Calm and slow is your flirting voice. Do not fake a deep one.' },
    { text: 'Get one outfit fully ready: fits well, clean, good shoes. Trim, nails, breath, perfume.', say: '', tip: 'Hang it where you see it. No excuse left to stay in.' },
  ] },
  { name: 'Be seen', small: 'Stand outside for 5 minutes. Phone in pocket.', steps: [
    { text: 'Sit in a café for 30 minutes without touching your phone. Look up.', say: '', tip: 'You are practising being comfortable, nothing else.' },
    { text: 'Look at 3 people, smile, keep walking.', say: '', tip: 'No words needed. A quick look, not a stare. If they look away, move on.' },
    { text: 'Say hi to 3 people today, men and women.', say: "Hey, how's it going?", tip: 'Just hi. You are not starting anything.' },
    { text: 'Go to one place where people talk: a class, meetup, pub quiz or open mic. Stay one hour.', say: 'Is it your first time here too?', tip: 'Go early. A half-empty room is much easier.' },
  ] },
  { name: 'Start talking', small: 'Ask any stranger what time it is.', steps: [
    { text: 'In a café, ask someone about their order.', say: "Is that actually good? I've been debating what to get.", tip: 'The place gives you the line. The line only opens the door.' },
    { text: 'Ask a woman one easy question about where you both are. Then thank her and leave.', say: 'Quick question: do you know if this place has live music?', tip: 'Move within 3 seconds. Hovering makes it awkward.' },
    { text: 'Give 3 women or men one light comment about the moment.', say: 'This queue has its own personality.', tip: 'Smile first, then speak.' },
    { text: 'Start one chat, then end it well while it is still good.', say: "I've got to go, but it was really nice talking to you.", tip: 'Leaving well takes the fear out of starting.' },
  ] },
  { name: 'Keep it going', small: 'Ask one friend a question that starts with "What do you love about..."', steps: [
    { text: 'Have a 5-minute chat with a new person. Ask, react, then share something of yours.', say: "Nice, I used to think that was boring. What's the fun part?", tip: 'Ask, react, share. Only questions feels like an interview.' },
    { text: 'Go from fact to feeling once in a chat.', say: 'What did you actually love about it?', tip: 'Facts are small talk. Feelings are connection.' },
    { text: 'Use what she just said for your next line. No planning ahead.', say: 'Wait, go back. You did what?', tip: 'When you listen, you never run out of things to say.' },
    { text: 'Tease the situation once, never her looks or worries.', say: 'That is an aggressively complicated coffee order.', tip: 'You should both be laughing.' },
  ] },
  { name: 'Flirt', small: 'Give one person a real compliment today.', steps: [
    { text: 'Tell a woman you like her style. Then go, without waiting for anything.', say: 'Hey, I really like your style. Have a great day.', tip: 'Compliment what she chose: clothes, tattoo, energy.' },
    { text: 'Playfully disagree with someone you find attractive.', say: "Pineapple on pizza? And I was just starting to like you.", tip: 'Say it with a smile. Serious faces kill it.' },
    { text: 'Hold eye contact one second longer while she talks, then smile.', say: '', tip: 'Slow down your talking too. Calm is attractive.' },
    { text: 'Say clearly that you are interested.', say: "I'll be honest, I came over because I think you're cute.", tip: 'Honest beats clever. She knows where she stands.' },
  ] },
  { name: 'Ask her out', small: 'Message one woman you already know and ask how she is.', steps: [
    { text: 'Ask for her Instagram or number after a good chat.', say: "I'm enjoying this. Give me your number and let's continue it over a drink.", tip: 'Ask at the best moment, not when it is dying.' },
    { text: 'Message her the same evening about something you two joked about.', say: 'Survived the complicated coffee?', tip: 'One message. Then put the phone away.' },
    { text: 'Suggest one clear plan: day, time, place.', say: 'Drinks on Friday, 8 PM, Indiranagar. You in?', tip: '"We should hang out some time" never happens.' },
    { text: 'Collect one no this week, and take it with a smile.', say: 'No worries, it was nice meeting you.', tip: 'A no means you asked. Most men never get that far.' },
  ] },
  { name: 'The date', private: true, small: 'Pick the place for your next date and save it.', steps: [
    { text: 'Plan a date with two places close together. Sit side by side, not across.', say: "There's a place next door you'll like. Come.", tip: 'Moving together makes one evening feel like three.' },
    { text: 'Ask one question nobody asks her.', say: 'When did you last do something for the first time?', tip: 'Then answer it yourself too.' },
    { text: 'Tell her one thing you find attractive about her, slowly.', say: 'You get this look when you talk about things you love. It is very attractive.', tip: 'Say it, then stay quiet. Let it land.' },
    { text: 'Offer your hand when you walk or cross the road.', say: 'Come, give me your hand.', tip: 'If she takes it and stays close, good. If she lets go, relax and carry on.' },
    { text: 'If it feels warm, ask for the kiss.', say: "I've wanted to kiss you for the last ten minutes. Can I?", tip: 'Asking with calm eye contact is hot. It is not awkward.' },
  ] },
  { name: 'Turn up the heat', private: true, small: 'Send one flirty line to someone you are already dating.', steps: [
    { text: 'Get your place ready: clean room, fresh sheets, soft light, music, water, condoms.', say: '', tip: 'You relax when everything is ready. She notices too.' },
    { text: 'Build it over text during the day, with someone who flirts back.', say: "I keep thinking about how you said goodbye last time.", tip: 'Hint, do not describe. If she plays along, go one step further.' },
    { text: 'Slow everything down. Come close, speak softly, stop just before the kiss.', say: 'No rush. I like this part.', tip: 'Tension is in the waiting.' },
    { text: 'Invite her over, and make it easy to say no.', say: 'I make a very good chai and a very average playlist. Want to come over?', tip: 'If she says not tonight, be exactly as warm as before.' },
    { text: 'Ask what she likes, and tell her what you like.', say: 'Tell me what you like. I want to get it right.', tip: 'Keep asking as you go. Her pleasure first. Always use protection.' },
    { text: 'The next morning, send something warm.', say: 'Last night was really good. So are you.', tip: 'This is what makes her want to see you again.' },
  ] },
];
export const STEPS = PATH.flatMap((c, ci) => c.steps.map((s, si) => ({ ...s, ci, si, chapter: c.name, small: c.small, home: !!c.home, private: !!c.private })));
export const stepOf = (state) => STEPS[Math.min(STEPS.length - 1, Math.max(0, state?.playStep || 0))];
export const chapterStart = (ci) => STEPS.findIndex((s) => s.ci === ci);

// Things to say, by moment.
export const LINES = [
  ['start', 'Start', ["Hey, you look like you know this place. What's good here?", "I'm trying to talk to one new person today. Congratulations.", "Settle something for me: chai or coffee people, who's more fun?", 'How do you know the host?', "I can't decide if I love this song or hate it. Vote?", "Hi, I'm Koach. I had to come and say hello."]],
  ['more', 'Keep going', ["What's something you're weirdly good at?", 'What would you be doing tonight if you had no work tomorrow?', "What's your most useless talent?", "Tell me something you've changed your mind about.", "What's the best thing that happened to you this week?", 'Are you more planned or more "let us see what happens"?']],
  ['flirt', 'Flirt', ["You're trouble. I can tell.", "I was going to play it cool, but you're making that difficult.", "Okay, that laugh is dangerous.", "I like you. You're a bit strange. The good kind.", 'You and me would be a terrible influence on each other.', "Careful, I'm starting to enjoy this."]],
  ['ask', 'Ask her out', ["I want to see you again. Are you free on Friday?", "Let's continue this somewhere with better music.", "I know a place that does amazing desserts. Thursday?", "Give me your number. I'll send you that song, and then I'll ask you out."]],
  ['text', 'Text her', ['I just walked past the place where you laughed at me.', "Your turn to pick the place. I'm judging your taste.", 'Tell me one good thing about your day.', 'Friday, 8 PM. Wear something you feel good in.', 'I had a really good time. When do I see you again?']],
  ['no', "When it's a no", ['No worries at all. Have a good night.', 'Fair enough. Nice meeting you.', 'Respect. Thanks for being honest.']],
];
// Sensual talk, for someone who is already flirting back.
export const HEAT = [
  ["You're making it very hard to concentrate on what you're saying.", "I've been looking at your lips for a while. I'm not even sorry.", 'Come closer. I want to tell you something.', 'I like the way you smell. It is a little unfair.', 'What are you thinking right now? Honestly.'],
  ['I want to take my time with you.', 'Tell me one thing that drives you crazy. The good kind.', 'If we were alone right now, what would you want me to do first?', "I've been thinking about your neck all evening.", 'Can I kiss you again? I liked that a lot.'],
  ['Show me how you like it.', 'Slower, or more?', 'Do you like this?', 'I love the way you react to that.', 'I do not want this night to end.'],
];
export const HEAT_NAMES = ['Tension', 'Getting closer', 'In the moment'];
export const SIGNS = {
  go: ['She asks you things back', 'She stays, turns to you, leans in', 'She touches your arm or keeps the chat going', 'She says yes, clearly'],
  stop: ['Short answers, looking around or at her phone', 'She steps back or goes quiet', '"Maybe", "I should go", or a nervous laugh', 'She is drunk. Then it is a no, always'],
};

// Dice. e = energy (1 low, 2 high), m = money (0 free, 1 spend), p = people (0 alone, 1 with someone)
export const DICE = [
  ['Go to a pub alone, sit at the bar, and talk to whoever sits next to you.', 2, 1, 0], ['Find a stand-up or open mic tonight. Sit in the front.', 2, 1, 0], ['Go dancing for one hour. Bad dancing counts double.', 2, 1, 0],
  ['Join a pub quiz and ask a table if they need one more.', 2, 1, 0], ['Try a new class this week: salsa, pottery, climbing or improv. Book it now.', 2, 1, 0], ['Eat dinner at a shared table or the counter. Phone stays in your pocket.', 1, 1, 0],
  ['Go to a café you have never been to and learn the barista\'s name.', 1, 1, 0], ['Go to a bookshop and ask someone for a recommendation.', 1, 0, 0], ['Walk in Cubbon Park or Lalbagh and say hi to 5 dog owners. Ask the dog\'s name.', 1, 0, 0],
  ['Join a free run or a game at a nearby ground. Ask if you can play.', 2, 0, 0], ['Walk on Church Street or a busy street for 45 minutes and give 2 compliments.', 2, 0, 0], ['Put on your best outfit and go for a walk like you own the city.', 1, 0, 0],
  ['Call a friend right now: "I am outside in an hour, come."', 2, 1, 1], ['Take someone for the spiciest food you can find.', 2, 1, 1], ['Go bowling, karting or to an arcade. Loser buys drinks.', 2, 1, 1],
  ['Karaoke night. Nobody is allowed to be good.', 2, 1, 1], ['Go to a gig or DJ night with one friend. Talk to one new group together.', 2, 1, 1], ['Dessert crawl: three places, one dessert each.', 1, 1, 1],
  ['Invite 2 people home for chai, cards and bad music.', 1, 0, 1], ['Late-night drive or walk with someone. Each plays one song and tells its story.', 1, 0, 1], ['Play a sport with friends and ask each one to bring one new person.', 2, 0, 1],
  ['Cook something together with someone. The mess is the fun.', 1, 0, 1], ['Street food walk: five stalls, small bites, one friend.', 2, 0, 1], ['Rooftop or terrace evening. No phones for one hour, only talking.', 1, 0, 1],
];
export function rollDice({ e, m, p }, not = -1) {
  const ok = DICE.map((d, i) => ({ d, i })).filter(({ d, i }) => i !== not && (!e || d[1] === e) && (m === null || d[2] <= m) && (p === null || d[3] === p));
  const pick = (ok.length ? ok : DICE.map((d, i) => ({ d, i })))[Math.floor(Math.random() * (ok.length || DICE.length))];
  return pick.i;
}

// Sealed dares: you only see it once you're outside.
export const SEALED = [
  { text: 'Get one "no". Ask a stranger for something silly.', say: 'Can I have a bite of that?' },
  { text: 'High-five a stranger.', say: 'Quick, high five!' },
  { text: 'Ask someone which of two things you should buy, and buy it.', say: 'Which one would you pick?' },
  { text: 'Tell someone they made your day better.', say: 'You just made my day, thank you.' },
  { text: 'Introduce two strangers to each other.', say: "You two should talk. What's your name?" },
  { text: 'Ask an attractive woman for her honest opinion on your outfit.', say: 'Be honest: does this shirt work?' },
  { text: 'Sit next to someone instead of alone.', say: 'Mind if I sit here?' },
  { text: 'Ask a couple how they met.', say: 'You two look happy. How did you meet?' },
  { text: 'Ask someone for the best thing to do in Bangalore tonight. Then do it.', say: 'What would you do in Bangalore tonight?' },
  { text: 'Get one "no" from a waiter. Ask for a free dessert.', say: "It's not my birthday, but can I still get a free dessert?" },
  { text: 'Ask a stranger to teach you one word in their language.', say: 'Teach me one word I can use tonight.' },
  { text: 'Order for yourself exactly what the person next to you is having.', say: 'That looks great. I will copy you.' },
];

// Mystery Saturday: five envelopes, one opens at a time.
const pick = (l) => l[Math.floor(Math.random() * l.length)];
export function newMystery(date) {
  const area = pick(['Indiranagar', 'Church Street', 'Koramangala', 'Jayanagar', 'HSR Layout']);
  return { date, at: 0, steps: [
    pick(['Shower, music on loud, best outfit. You leave in 40 minutes.', 'Wear the one thing you keep "for later". Leave in 40 minutes.', 'Call one friend and say only: "Get ready, no questions." If nobody comes, you still go.']),
    `Go to ${area}. No searching for places on the way. Walk till one place feels right.`,
    pick(['Sit at the bar or a shared table. Ask someone what to order, and order exactly that.', 'Find the table that laughs the most. Sit near it and ask what is so funny.', 'Ask the first friendly face what they would do here tonight.']),
    pick(['Change the place. Ask a stranger where to go next, and go there.', 'Go where there is live music, or follow the sound of it.', 'Find something to play: pool, darts, cards, foosball. Ask someone to join.']),
    pick(['Last one: tell one woman you noticed her, and why. Then see where the night goes.', 'Last one: get one new name and one new Instagram before you go home.', 'Last one: dance to one full song. Then talk to whoever danced next to you.']),
  ] };
}

// Fun is earned: no must-dos left, and 3 tasks finished or 2 focused hours.
export function funProgress(day) {
  const real = (day?.blocks || []).filter((b) => !['review', 'break', 'meal'].includes(b.type) && !/wind down/i.test(b.title));
  const done = real.filter((b) => b.done).length + (day?.extraDone || 0);
  const must = real.filter((b) => b.important && !b.done).length;
  const focus = day?.focusMins || 0;
  return { done, must, focus, goal: real.some((b) => b.done && b.goalTaskId), earned: must === 0 && (done >= 3 || focus >= 120) };
}
export const FUN_LINES = {
  sensei: 'Dojo is closed. You fought well. Now go out and live, student.', lasso: 'Well look at you, all done! Time to put on a nice shirt and go make some memories.', miyagi: 'Work is finished. Even the bonsai needs sun. Go outside.',
  gentle: 'You did enough today. Really. Go and enjoy yourself.', corner: 'Final bell! You won the day, kid. Now go celebrate.', wizard: 'The quest is complete. To the tavern, my friend!',
  detective: 'Case closed. The evidence says you need a social life. Go.', captain: 'Mission complete. The crew has shore leave. That is an order.', cricket: 'And that is stumps! What an innings. Off to the party now.',
  nature: 'With the hunt over, he leaves the cave to find his own kind. Wonderful.', future: 'We remember this night, not the work. Go out.', butler: 'Work is done, sir. Your evening awaits, and so do your better shoes.',
};
export function funLine(key, prog) {
  const what = prog?.goal ? `You finished ${prog.done} task${prog.done === 1 ? '' : 's'} and moved a goal forward.` : prog?.done >= 3 ? `You finished ${prog.done} tasks.` : 'You put in real focus today.';
  return `${what} ${FUN_LINES[key] || FUN_LINES.gentle}`;
}
