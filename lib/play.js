// Play: the fun and social side. Plain data and rules, no AI. Nothing here is sent to Gemini.
// home = done alone at home. private = never shown on the lock screen or sent to the cloud voice.
// One chapter = one step. Summary, lines to use, and one thing to practise.
// Chapters come from the handbook PDF (8-20), from topics on the site, and a few added for dating.
export const STEPS = [
 {
  "name": "Know your own mind",
  "src": "Book, chapter 8",
  "sum": [
   "Good talk starts with knowing what you think. If you have opinions and small stories ready, you never search for words.",
   "Say what you like, stay open to what she likes."
  ],
  "lines": [
   "I love it because...",
   "I'm the opposite, actually. I like..."
  ],
  "text": "Pick 5 subjects you love. For each, say out loud: one opinion, one reason, one small story.",
  "say": "I love it because...",
  "tip": "",
  "small": "Say one opinion out loud, with one reason.",
  "home": true
 },
 {
  "name": "Collect your material",
  "src": "Book, chapter 9",
  "sum": [
   "Answer simple questions about yourself. Every answer gives you four things to talk about: an opinion, a reason, a memory and a question for her."
  ],
  "lines": [
   "What is your favourite film and why?",
   "What did you actually love about that trip?"
  ],
  "text": "Fill in 5 answers in \"My stories\" on this page. Read them before you go out.",
  "say": "",
  "tip": "",
  "small": "Fill in one answer in \"My stories\".",
  "home": true
 },
 {
  "name": "Your voice",
  "src": "Book, chapter 10",
  "sum": [
   "A flat voice makes good words boring. Change your speed, go up and down, and pause before the important part.",
   "Do not fake a deep voice. Calm and slow is already attractive."
  ],
  "lines": [
   "I had the best night yesterday."
  ],
  "text": "Record one line three ways: normal, excited, calm. Then tell a story and pause just before the best part.",
  "say": "I had the best night yesterday.",
  "tip": "",
  "small": "Say one line slowly, with one pause.",
  "home": true
 },
 {
  "name": "Be playful",
  "src": "Book, chapter 11",
  "sum": [
   "You do not need jokes. Playful is enough: a funny observation, a silly comparison, laughing at yourself.",
   "Tease the situation or a small choice. Never her looks or worries."
  ],
  "lines": [
   "That is an aggressively complicated coffee order.",
   "This queue has its own personality."
  ],
  "text": "Make one playful comment to someone today. Not a joke, just something you notice.",
  "say": "This queue has its own personality.",
  "tip": "",
  "small": "Make one friend laugh by message."
 },
 {
  "name": "Look ready",
  "src": "Book, chapter 12",
  "sum": [
   "Clean, fitting clothes and good shoes. Trimmed hair, fresh breath, nice smell. Few good things beat many average ones.",
   "Dress for the place you are going to."
  ],
  "lines": [],
  "text": "Prepare one full outfit that makes you feel good. Trim, nails, perfume. Hang it where you can see it.",
  "say": "",
  "tip": "",
  "small": "Clean your shoes.",
  "home": true
 },
 {
  "name": "Good manners",
  "src": "Book, chapter 13",
  "sum": [
   "Make people comfortable: hold the door, make space, offer help. Offer it, never force it.",
   "You can be direct and kind at the same time."
  ],
  "lines": [
   "After you.",
   "Do you want this seat?"
  ],
  "text": "Do 3 small kind things for strangers today, and look at them when you do.",
  "say": "After you.",
  "tip": "",
  "small": "Hold one door today."
 },
 {
  "name": "Decide before you go",
  "src": "Book, chapter 14",
  "sum": [
   "Do not go out hoping something happens. Choose something you control, like \"I start three conversations\".",
   "How she reacts is up to her. Starting is up to you."
  ],
  "lines": [
   "Tonight I start three conversations."
  ],
  "text": "Go out once with one clear aim: start 3 conversations. That is the whole win.",
  "say": "Tonight I start three conversations.",
  "tip": "",
  "small": "Say your aim out loud before you leave."
 },
 {
  "name": "Start with a smile",
  "src": "Book, chapter 15",
  "sum": [
   "Look for a moment, smile, and see. If she smiles back, saying hello is easy. If she looks away, let it go.",
   "A smile only means hello is welcome. Nothing more yet."
  ],
  "lines": [
   "Hi.",
   "Hey, how's it going?"
  ],
  "text": "Smile at 5 people today, men and women. If one smiles back, say hi.",
  "say": "Hi.",
  "tip": "",
  "small": "Smile at one person."
 },
 {
  "name": "Move in 3 seconds",
  "src": "From the site: approach nerves",
  "sum": [
   "The longer you wait, the scarier it gets, and hovering looks odd. See her, breathe out, walk.",
   "Being nervous is normal. Go with the nerves, not after them."
  ],
  "lines": [
   "Hey, quick question.",
   "I have about ten seconds of courage left, so: hi."
  ],
  "text": "Three times today: the moment you want to talk to someone, go within 3 seconds. Any question will do.",
  "say": "Hey, quick question.",
  "tip": "",
  "small": "Ask one stranger what time it is, within 3 seconds."
 },
 {
  "name": "Make contact",
  "src": "Book, chapter 16",
  "sum": [
   "The first line only opens the door. It does not need to be clever.",
   "Be a normal, curious person. No pickup lines. Do not start with \"sorry to bother you\". A short, happy chat is a full success."
  ],
  "lines": [
   "Hey, quick question—do you actually get work done sitting outside, or is it just nicer than being inside?",
   "You look like a regular. What should I order?"
  ],
  "text": "Open with 2 women today using something around you. Thank them and leave whenever you like.",
  "say": "Is that actually good? I've been debating what to order.",
  "tip": "",
  "small": "Ask any stranger one question about the place."
 },
 {
  "name": "Bars, clubs and parties",
  "src": "Book, chapter 17",
  "sum": [
   "Be part of the place, not a hunter in it. Order something, enjoy the music, talk to everyone.",
   "After she answers, leave your first line behind and talk about what she said. Do not open with sex talk."
  ],
  "lines": [
   "How do you know the host?",
   "You two look like the fun table. What am I missing?"
  ],
  "text": "Go to one bar, party or event. Talk to 3 people, starting with whoever is closest.",
  "say": "You two look like the fun table. What am I missing?",
  "tip": "",
  "small": "Go to one event for 30 minutes."
 },
 {
  "name": "Cafés, shops and streets",
  "src": "Book, chapter 18",
  "sum": [
   "She is not expecting to be approached here, so let the place be your reason.",
   "If she answers short and goes back to her thing, leave. If she stays, follow it."
  ],
  "lines": [
   "Have you read this one? I'm trying to decide whether it's actually worth buying.",
   "I can't decide whether I like this or whether I just don't understand it.",
   "Do you actually concentrate better outside, or is it just more pleasant?"
  ],
  "text": "Start one chat in a café, one in a shop. Stay only if she is adding to it.",
  "say": "Have you read this one? I'm trying to decide whether it's actually worth buying.",
  "tip": "",
  "small": "Ask a shopkeeper for a recommendation."
 },
 {
  "name": "Direct or indirect",
  "src": "From the site: openers",
  "sum": [
   "Indirect: start with the place or an opinion. Easy, low pressure. Direct: tell her you noticed her. Braver and clearer.",
   "Loud place, short and direct. Quiet place, calm and slower. Your face must match your words."
  ],
  "lines": [
   "Hey. I saw you, and I'd have regretted not saying hi.",
   "Quick debate: mountains or beach, and you must defend it."
  ],
  "text": "Use one direct opener today. Just say why you came over.",
  "say": "I'll be honest, I came over because I think you're really attractive.",
  "tip": "",
  "small": "Use one opinion question on anyone."
 },
 {
  "name": "Really listen",
  "src": "Book, chapter 19",
  "sum": [
   "Stop checking yourself in your head. Listen to what she says, and your next line is already there.",
   "Phone away, look at her, let a pause be a pause. Is she asking you things back? Good sign."
  ],
  "lines": [
   "Wait, go back. You did what?",
   "You said that like there is a story behind it."
  ],
  "text": "In one chat, use only her last sentence to choose your next one. No planning.",
  "say": "Wait, go back. You did what?",
  "tip": "",
  "small": "Do it with a friend on a call."
 },
 {
  "name": "Make small talk fun",
  "src": "Book, chapter 20",
  "sum": [
   "Find out who she is. Do not try to impress. Ask, react, then share something of yours.",
   "Go from fact to feeling. \"Where did you travel?\" is a fact. \"What did you love about it?\" is a connection."
  ],
  "lines": [
   "So what part do you actually enjoy?",
   "What did you actually love about that trip?",
   "That's interesting; I used to think that field was mostly X."
  ],
  "text": "Have a 5-minute chat. Ask one feeling question, and share one thing for every two you ask.",
  "say": "So what part do you actually enjoy?",
  "tip": "",
  "small": "Ask a friend what they love about their work."
 },
 {
  "name": "Tell a good story",
  "src": "From the site: storytelling",
  "sum": [
   "A hook, a problem, the moment it turned, the end. Under 2 minutes. Fewer details.",
   "Do not say \"I am brave\". Tell what happened and let her see it. Pause before the twist."
  ],
  "lines": [
   "So this one time, I completely messed up...",
   "You will not believe what happened to me at the gym."
  ],
  "text": "Pick one story from \"My stories\". Tell it to one person today in under 2 minutes.",
  "say": "So this one time, I completely messed up...",
  "tip": "",
  "small": "Tell it once to your phone and listen."
 },
 {
  "name": "Turn the chat into flirting",
  "src": "From the site: push and pull",
  "sum": [
   "Give warmth, then a small playful step back, then warmth again. About 70% warm, 30% teasing.",
   "It only works if she already enjoys the chat. The push must make her laugh, never hurt.",
   "Then slow down, hold her eyes one second longer, and lower your voice a little."
  ],
  "lines": [
   "You're really smart. It's almost annoying.",
   "I was going to play it cool, but you're making that difficult.",
   "Are you always like this, or am I special?"
  ],
  "text": "In one good chat, say one warm thing with a small tease, and hold eye contact one second longer.",
  "say": "You have great taste. Well, except for that song.",
  "tip": "",
  "small": "Tease a friend in a warm way."
 },
 {
  "name": "Inside jokes",
  "src": "From the site: callbacks",
  "sum": [
   "Remember one funny moment and bring it back later in one short sentence. It feels like you two already have a history.",
   "Two or three in an evening is plenty. Only happy moments."
  ],
  "lines": [
   "This is almost as complicated as your coffee.",
   "That goes on the list, right after the pizza thing."
  ],
  "text": "Bring back one earlier joke, in a chat or by text.",
  "say": "This is almost as complicated as your coffee.",
  "tip": "",
  "small": "Do it with a friend by text."
 },
 {
  "name": "Build real closeness",
  "src": "From the site: comfort",
  "sum": [
   "Go step by step: likes, then opinions, then experiences, then what matters to you.",
   "Share first, then ask. Changing places together helps: café, walk, dessert. Too much comfort with no flirting makes you just a friend, so keep both."
  ],
  "lines": [
   "What makes you feel at home with someone?",
   "What are you proud of that nobody asks about?"
  ],
  "text": "Share one real thing about yourself with someone new, then ask them the same.",
  "say": "What are you proud of that nobody asks about?",
  "tip": "",
  "small": "Tell a friend one thing you never told them."
 },
 {
  "name": "Say you are interested",
  "src": "Book, final summary",
  "sum": [
   "If you both enjoy it, say it clearly. Hints and tricks only confuse.",
   "Ask for the number at the best moment, not when the chat is dying."
  ],
  "lines": [
   "I'm enjoying this. Give me your number and let's continue it over a drink.",
   "I'd be annoyed with myself if I left without asking for your number."
  ],
  "text": "Tell one woman you like talking to her, and ask for her number or Instagram.",
  "say": "I'm enjoying this. Give me your number and let's continue it over a drink.",
  "tip": "",
  "small": "Ask someone you know to join you for chai."
 },
 {
  "name": "Take a no like a king",
  "src": "From the site: rejection",
  "sum": [
   "A no is not about your worth. Smile, thank her, go. She remembers how you left.",
   "Do not hang everything on one woman. Meet many people and one no weighs nothing."
  ],
  "lines": [
   "No worries at all. Have a good night.",
   "Fair enough. It was nice meeting you."
  ],
  "text": "Collect one \"no\" today. Ask for something silly if you have to.",
  "say": "Can I have a bite of that?",
  "tip": "",
  "small": "Ask a waiter for a free dessert."
 },
 {
  "name": "Text her",
  "src": "From the site: texting",
  "sum": [
   "Never just \"hey\". Mention something you two laughed about.",
   "One message, then wait. No long paragraphs, no chasing, no early sex talk. After 10 to 20 messages, suggest a plan."
  ],
  "lines": [
   "Survived the complicated coffee?",
   "Important: did you win the argument with your friend?"
  ],
  "text": "Send one message about something you two talked about. Then put the phone away.",
  "say": "Survived the complicated coffee?",
  "tip": "",
  "small": "Text one old friend something funny."
 },
 {
  "name": "Ask her out",
  "src": "From the site: getting a date",
  "sum": [
   "One day, one time, one place. \"Some time\" never happens.",
   "Check the day before with one light message."
  ],
  "lines": [
   "Drinks on Friday, 8 PM, Indiranagar. You in?",
   "Wednesday or Friday? One of them is ours."
  ],
  "text": "Ask one woman out with a day, a time and a place.",
  "say": "Drinks on Friday, 8 PM, Indiranagar. You in?",
  "tip": "",
  "small": "Choose the place and time first."
 },
 {
  "name": "The date",
  "src": "Added for you",
  "sum": [
   "Two places close together, sitting side by side. Moving makes one evening feel like three.",
   "Ask what nobody asks, flirt early, and tell her what you find attractive about her."
  ],
  "lines": [
   "There's a place next door you'll like. Come.",
   "When did you last do something for the first time?",
   "You get this look when you talk about things you love. It is very attractive."
  ],
  "text": "Plan a date with two stops, and tell her one thing you find attractive about her.",
  "say": "You get this look when you talk about things you love. It is very attractive.",
  "tip": "",
  "small": "Save two places for your next date.",
  "private": true
 },
 {
  "name": "Touch and the kiss",
  "src": "Added for you",
  "sum": [
   "Start small: your hand when you cross the road, sitting closer. If she stays close or comes closer, good. If she moves back, so do you.",
   "Slow down, look at her lips, and ask. Asking calmly is hot."
  ],
  "lines": [
   "Come, give me your hand.",
   "I've wanted to kiss you for the last ten minutes. Can I?"
  ],
  "text": "On a date that feels warm, offer your hand. If it stays warm, ask for the kiss.",
  "say": "I've wanted to kiss you for the last ten minutes. Can I?",
  "tip": "",
  "small": "Read the \"Ask for the kiss\" lines in After dark.",
  "private": true
 },
 {
  "name": "Turn up the heat",
  "src": "Added for you",
  "sum": [
   "Tension is in the waiting. Come close, talk softly, stop just before.",
   "Have your place ready: clean room, soft light, music, water, condoms. Invite her and make no easy to say. If it is not tonight, be just as warm."
  ],
  "lines": [
   "No rush. I like this part.",
   "I make a very good chai and a very average playlist. Want to come over?"
  ],
  "text": "Get your place ready, then invite someone you are already dating.",
  "say": "I make a very good chai and a very average playlist. Want to come over?",
  "tip": "",
  "small": "Change the sheets and buy condoms.",
  "private": true
 },
 {
  "name": "Make it good for her",
  "src": "Added for you",
  "sum": [
   "Ask what she likes and follow it. Slow first. Her pleasure first. Keep checking with small questions, and always use protection.",
   "If she goes quiet or stops, stop too, and be sweet about it.",
   "The next morning, write something warm."
  ],
  "lines": [
   "Tell me what you like. I want to get it right.",
   "Do you like this?",
   "Last night was really good. When do I see you again?"
  ],
  "text": "Next time you are with someone, ask what she likes, and do exactly that.",
  "say": "Tell me what you like. I want to get it right.",
  "tip": "",
  "small": "Read \"Find out what she likes\" in After dark.",
  "private": true
 },
 { "name": "The whole book on one page", "src": "Book, final summary", "sum": ["Nine steps, and what to ask yourself at each moment."], "lines": [], "text": "Read the nine steps out loud once.", "say": "", "tip": "", "small": "", "home": true },
 { "name": "The 14-day plan", "src": "Book, practice plan", "sum": ["What to train on each day, for two weeks."], "lines": [], "text": "Pick the part you are weakest in, and start there.", "say": "", "tip": "", "small": "", "home": true }
];
export const stepOf = (state) => STEPS[Math.min(STEPS.length - 1, Math.max(0, state?.playStep || 0))];

export const SIGNS = {
  go: ['She asks you things back', 'She stays, turns to you, leans in', 'She touches your arm or keeps the chat going', 'She says yes, clearly'],
  stop: ['Short answers, looking around or at her phone', 'She steps back or goes quiet', '"Maybe", "I should go", or a nervous laugh', 'She is drunk. Then it is a no, always'],
};

// Quick check from the handbook's last page.
export const POCKET = [['Before', 'What do I want from this?'], ['First words', 'What fits this place?'], ['First minute', 'Is she joining in by herself?'], ['Talking', 'What is interesting about what she just said?'], ['Playful', 'Can I make this lighter, without hurting her?'], ['Romantic', 'Did I actually say I am interested?'], ['Closer', 'Is it a clear yes from both of us?'], ['Leaving', 'Is she happier than before we met?']];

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
  const real = (day?.blocks || []).filter((b) => !['play', 'playread'].includes(b.routineId) && !['review', 'break', 'meal'].includes(b.type) && !/wind down/i.test(b.title));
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

// ---------- Chat log ----------
export const LENGTHS = [['quick', 'Quick hello', 'under a minute'], ['mid', 'A few minutes', '1 to 5'], ['long', 'A real chat', 'more than 5']];
export const WORKED = [['opener', 'My opener'], ['question', 'A follow-up question'], ['joke', 'A joke'], ['tease', 'Teasing'], ['story', 'A story'], ['direct', 'Being direct'], ['none', 'Nothing yet']];
export const WEEK_TARGET = 25;
export function bestThing(log) {
  const c = {};
  for (const e of log || []) if (e.worked && e.worked !== 'none') c[e.worked] = (c[e.worked] || 0) + 1;
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
  return top ? { name: WORKED.find((w) => w[0] === top[0])?.[1], n: top[1] } : null;
}

// ---------- Earphone coach ----------
export const COACH_VOICES = [['aura2:thalia', 'Thalia · female'], ['aura2:helena', 'Helena · female'], ['aura2:pandora', 'Pandora · British female'], ['aura2:odysseus', 'Odysseus · calm male'], ['aura2:draco', 'Draco · British male']];
const ROUNDS = [
  { name: 'Warm up', before: ['Hey. I am with you. Shoulders down. Breathe in. And a long breath out.', 'Look up from the ground, and walk a little slower than usual.', 'Smile at the next person who looks at you. Only a smile.', 'Good. Now find someone to talk to. Not the perfect person. The nearest one.'], after: 'One easy question is enough. Then you can say thanks and go.' },
  { name: 'Stay longer', before: ['Nice. Round two. You are already warmer than most people here.', 'Same thing, but this time, stay. When she answers, ask about her answer.', 'Look around. Who looks relaxed? Walk towards her.'], after: 'Ask, react, share. No planning ahead.' },
  { name: 'Playful', before: ['Round three. Now we have some fun.', 'Tease the moment, not her. Say something warm first, then a small push.', 'Slow voice. Small smile. Pick someone you actually like.'], after: 'If she laughs, stay. If she looks away, be nice and leave.' },
  { name: 'Direct', before: ['Round four. The honest one.', 'You are not selling anything. You just tell her why you came over.', 'Stand tall, breathe out, and find the one you noticed.'], after: 'If it goes well, ask for her number before the best moment is over.' },
];
// Returns [{ say, wait }] : a line, then seconds of quiet.
export function coachScript(round, line, backup) {
  const r = ROUNDS[Math.min(round, ROUNDS.length - 1)];
  return { name: r.name, steps: [
    ...r.before.map((say, i) => ({ say, wait: i === 0 ? 5 : i === r.before.length - 1 ? 20 : 12 })),
    { say: `Here is your line. ${line}`, wait: 4, line }, { say: 'Say it once in your head.', wait: 5, line },
    { say: `Or this one. ${backup}`, wait: 5, line: backup },
    { say: r.after, wait: 3, line }, { say: 'Take your earphones out now, so she gets all of you.', wait: 4, line },
    { say: 'Three. Two. One. Go.', wait: 0, line },
  ] };
}
export const COACH_BACK = { did: ['You did it. That is one more than most people today.', 'Yes! Walk tall. Again in a minute.', 'Look at you. Easier than you thought, right?'], froze: ['That is okay. You are out here, and that counts. Ask the next person what time it is. Three. Two. One. Go.', 'No problem. Smaller one: just say hi to someone. Three. Two. One. Go.'] };
