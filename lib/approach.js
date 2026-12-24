// The 30 approaches. Each one adds a single new skill to the ones before it.
// "win" is always something YOU do. How she reacts never decides if you passed.
export const STAGES = [
  ['Break the ice', 'You can start with anyone'],
  ['Never go blank', 'You always have a next line'],
  ['Be interesting', 'She enjoys talking to you'],
  ['Flirt', 'She knows it is not just friendly'],
  ['Be direct', 'You say what you want, and you are fine with any answer'],
  ['Make it real', 'A chat turns into a date'],
];
const A = (stage, name, who, goal, win, say, then, focus, go, ease, stuck, small, skill) => ({ stage, name, who, goal, win, say, then, focus, go, ease, stuck, small, skill });
export const APPROACHES = [
  // 1. Break the ice
  A(0, 'Just say hi', 'Anyone at all', 'Look at someone, smile, say hi. Keep walking if you like.', 'You said it out loud and they could hear it.',
    ['Hi.', 'Hey, good evening.', 'Hey, how is it going?'], 'If they say hi back, smile. That is the whole job.', 'Your face. Smile before you speak, not after.',
    'They smile or say hi back.', 'They look away. They were busy, nothing more.', '"Have a good one." And go.', 'Smile at one person. No words.', 'say hello first'),
  A(0, 'Ask a tiny question', 'Anyone nearby', 'Ask one easy question, listen, say thanks.', 'You asked and you waited for the answer.',
    ['Quick question, do you know a good coffee place around here?', 'Is this the line for ordering?', 'Do you know if they close late today?'], '"Perfect, thank you." Then go, or stay if it feels nice.', 'Speak a little louder and slower than feels normal.',
    'They turn to you and explain more than they need to.', 'One word, eyes on the phone. Say thanks and go.', '"That helps, thank you."', 'Ask someone the time.', 'open with a question'),
  A(0, 'Add one more line', 'Anyone who answers you', 'Ask something, then say one thing after the answer.', 'You said one more sentence after their answer.',
    ['What did you order? It looks good.', 'Have you been here before?', 'Is it always this crowded?'], 'Say what you think about it: "Nice, I will try that." or "Good to know, I nearly ran away."', 'The second line. The first one is only the door.',
    'They add something or ask you something.', 'They nod and turn away.', 'Say what you see: "This place is packed today."', 'Ask the question and only say "nice".', 'go past the first line'),
  A(0, 'Talk to a woman', 'Any woman, not the one you like most', 'Start with something real from the place you are both in.', 'You spoke to her within 3 seconds of deciding.',
    ['You look like you know this place. What should I order?', 'Is that book any good? I need a new one.', 'Which one would you pick, this or this?'], 'React to her choice first: "Interesting, why that one?"', 'Come from the front or the side so she sees you. Leave an arm or more of space.',
    'She answers and stays turned to you.', 'Headphones on, walking fast, or alone somewhere empty or dark. Pick another moment.', '"I will trust you on this one."', 'Say only "hi" to her, with a smile.', 'talk to a woman without a big plan'),
  A(0, 'Swap names', 'A woman you just started talking to', 'Have a short chat, then give your name and get hers.', 'You said your name and asked for hers.',
    ["I'm Koach, by the way.", 'I should know your name if I am taking your food advice.', "We have talked for a whole minute. I'm Koach."], 'Say her name once, straight away: "Nice to meet you, Asha." It makes you remember it.', 'Say your own name slowly, like it matters.',
    'She gives her name with a smile, or asks about you.', 'She pauses or gives a short answer. Keep it light and wrap up.', '"What does your name mean?"', 'Give only your name. No need to ask.', 'become a person to her, not a stranger'),
  // 2. Never go blank
  A(1, 'Ask about her answer', 'A woman in a relaxed place', 'Ask one question, then two more about what she just said. No new topic.', 'You asked two follow-up questions.',
    ['What brings you here today?', 'What are you working on?', 'How do you know everyone here?'], 'Pick one word she said and ask about it. She says "a trip to Goa": "Goa? What was the best day?"', 'Listen for one word. That word is your next line.',
    'Her answers get longer.', 'Answers stay at one or two words after your second try.', 'Repeat her last word as a question: "Goa?" Then wait.', 'Ask one follow-up.', 'find your next line inside her answer'),
  A(1, 'Look, guess, ask', 'A woman by herself in a café, shop or event', 'Say what you see, guess something from it, then ask.', 'You used all three: look, guess, ask.',
    ['You have three notebooks open. I guess exam week. Am I close?', 'That is a serious coffee. Long day, or long night?', 'You are dressed for something good. Where are you going?'], 'Right or wrong, you win. Wrong: "Okay, so tell me the real story."', 'Guess about what she does or chose. Never about her body.',
    'She laughs or corrects you and tells you more.', 'She looks uncomfortable. "Just curious, enjoy your day."', 'Look around. Name one thing. "I like this song."', 'Say only what you see.', 'make a conversation from nothing'),
  A(1, 'Ask, react, share', 'Any woman who seems open to talking', 'After each answer: react, then share one small thing of yours.', 'You shared two things about yourself.',
    ['What do you do when you are not here?', 'Are you from Bangalore, or did the city steal you too?', 'What is your perfect Sunday?'], 'React: "No way." Share: "I tried that once and lasted two days." Then stop. Let her pick it up.', 'Three questions in a row is an interview. Put yourself in between.',
    'She asks you something back.', 'She never asks anything and looks around.', '"I am the opposite, actually. I..."', 'Share one thing.', 'give, not only ask'),
  A(1, 'Let it go quiet', 'A woman you have talked to for a minute', 'When it goes silent, wait three seconds and smile. Then speak.', 'You let one silence happen without rushing.',
    ['What was the best part of your week?', 'What are you looking forward to?', 'Are you more of a planner or a "let us see"?'], 'Count one, two, three in your head. Often she speaks first. If not: "Okay, new topic. Worst haircut you ever had?"', 'Shoulders down, breathe out. A pause looks confident.',
    'She fills the silence or smiles in it.', 'She uses the pause to look for a way out. Help her: "I will let you go."', '"My mind just went blank. Your turn to ask me something."', 'Pause one second before each answer.', 'stay calm in silence'),
  A(1, 'The five-minute chat', 'A woman you are curious about', 'Stay in one real conversation for about five minutes.', 'You stayed about five minutes, or until she wanted to go.',
    ['You look like you have a good story from this week.', 'What is something you are weirdly good at?', 'What made you smile today?'], 'Go: her answer, one more question about it, something of yours. When it fades, go back to something she said earlier.', 'Phone away. Look at her, not at the room.',
    'She turns her whole body to you. Time goes fast.', 'She checks her phone or the door twice.', '"Wait, go back. You said something about..."', 'Stay for two minutes.', 'hold a real conversation'),
  // 3. Be interesting
  A(2, 'Tell a tiny story', 'A woman in a relaxed chat', 'Tell one true story in under a minute.', 'You told it to the end.',
    ['Something stupid happened to me this week.', 'I have to tell someone this.', 'You will like this. So, yesterday...'], 'What you wanted, what went wrong, what you felt. Stop there. Then: "Has that happened to you?"', 'Fewer details. Pause just before the funny part.',
    'She laughs, reacts, or tells one of hers.', 'Her eyes leave you. End it fast: "Anyway, long story."', '"Okay, short version."', 'Tell it in two sentences.', 'hold attention'),
  A(2, 'From fact to feeling', 'A woman who is already talking', 'Turn one fact into how it felt.', 'You asked one feeling question.',
    ['What did you love about it?', 'What was that like for you?', 'Would you do it again?'], 'Stay with it: "That sounds like it meant a lot." Then share a feeling of your own.', 'Slow down here. This is where people remember you.',
    'She slows down, thinks, gets more alive.', 'She makes a joke to escape. Go light again.', '"What is the part nobody asks about?"', 'Ask "Did you enjoy it?"', 'make a chat feel real'),
  A(2, 'Guess who she is', 'A woman you have laughed with once', 'Make a playful guess about her character.', 'You made one guess, with a smile.',
    ['Let me guess. You are the one who plans every trip.', 'You look calm, but I think you are secretly chaos.', 'I bet you are the funny one in your family.'], '"How did you know?" or "Totally wrong!" both mean she is playing. Then: "Your turn. Guess me."', 'Guess good things. It should feel like you see her.',
    'She plays along or guesses you back.', 'She gets stiff. "I am a terrible judge, clearly."', '"What do people always get wrong about you?"', 'Guess her favourite food.', 'make her feel seen'),
  A(2, 'Use your stage voice', 'Any woman in a chat', 'Use one pause and one quiet sentence on purpose.', 'You paused before one important word.',
    ['I have one rule about first meetings. ... No boring questions.', 'I came here for coffee. ... I stayed for this conversation.', 'You know what I like about you? ... You do not pretend.'], 'After the line, say nothing. Let it land.', 'You have done this on stage. Same skill, for one person, much smaller.',
    'She leans in to hear you.', 'She cannot hear you or steps back. Speak up and give space.', 'Take a slow breath. Look at her. Then speak.', 'Say one sentence at half speed.', 'use your voice'),
  A(2, 'Leave while it is good', 'A woman you had a good chat with', 'End it first, at a happy moment.', 'You ended it warmly, before it faded.',
    ['I have to go, but this was the best part of my day.', "I'll let you get back to it. I really liked talking to you.", 'I am leaving while you still like me.'], 'If she looks a bit sad that you go, you may ask for her number. Not needed today.', 'Leave after a laugh, not after a silence.',
    '"Oh, already?" or she keeps talking.', 'She says bye fast. Also fine. You ended well.', '"It was lovely meeting you."', 'Say her name when you say bye.', 'be remembered'),
  // 4. Flirt
  A(3, 'A compliment that lands', 'A woman you find attractive', 'Compliment something she chose or how she is.', 'You said it plainly and did not ask for anything back.',
    ['I like how you say exactly what you think.', 'That jacket is a great choice. It suits you.', 'You have a really warm way of talking.'], 'Say it, smile, then move on with the chat. Do not wait for a thank you.', 'Mean it. One is enough.',
    'She smiles, looks down, touches her hair or gives one back.', 'A flat "thanks" and she closes up. Go back to normal talk.', '"I just wanted to tell you that."', 'Compliment her choice of drink or book.', 'show you like something about her'),
  A(3, 'Tease a little', 'A woman who is already laughing with you', 'Say something warm, then a small playful push.', 'You teased a small choice of hers, warmly.',
    ['You were perfect until the pineapple pizza.', 'You have great taste. Except for that song.', 'I trusted you, and you recommended this coffee.'], 'She teases back: "Okay, I deserved that." You lost a point, and that is fun.', 'Smile with your eyes. Without the smile it sounds like an insult.',
    'She laughs and hits back.', 'She looks hurt or explains herself. "I am joking, I actually love it."', '"I am going to need you to defend that."', 'Tease yourself instead.', 'be playful'),
  A(3, 'Hold her eyes', 'A woman you are enjoying', 'Keep eye contact one second longer than normal, then smile.', 'You did not look down first, two times.',
    ['Sorry, I lost my question. You did that.', 'You have a look when you are about to say something funny.', 'I am trying to listen, and you are making it difficult.'], 'Look away to the side, relaxed. Then come back. Do not stare.', 'Look at her when she talks. Slow blink. Soft face.',
    'She holds it, smiles, looks away and back again.', 'She looks away and does not come back. Look away more, talk about the place.', 'Just smile. You do not need words here.', 'Hold it while you say your name.', 'create a spark'),
  A(3, 'Bring back a joke', 'A woman you have laughed with', 'Bring back something funny from earlier in the chat.', 'You used one callback.',
    ['This is almost as risky as your coffee choice.', 'Is this another one of your famous plans?', 'I am adding that to the list, right after the pizza.'], 'She adds to it: now you two have an inside joke. Use it again when you leave.', 'Catch one funny thing in the first minutes and keep it.',
    'She laughs before you finish.', 'She does not remember. "Never mind, it was funny in my head."', 'Go back to the last thing she laughed about.', 'Repeat one funny word she said.', 'make it "your" conversation'),
  A(3, 'Say you noticed her', 'A woman you really noticed', 'Open directly. Tell her why you came over.', 'You said you noticed her, and gave your name.',
    ["Hey. I saw you and I'd have regretted not saying hi. I'm Koach.", 'You caught my eye. I wanted to meet you.', 'This is a bit random, but I think you are really attractive. What is your name?'], 'Give her a second. Then go normal: "So, what are you up to today?"', 'Stand still, speak calm, leave her room to go.',
    'She smiles, laughs, says her name.', 'She steps back, or says she has a boyfriend. "Lucky guy. Have a great day."', '"I had a better line. It is gone now."', 'Say "you have great energy" and go.', 'be honest about why you came'),
  // 5. Be direct
  A(4, 'She is with friends', 'A woman in a group', 'Say hi to the whole group first, then talk to her.', 'You spoke to everyone before you spoke to her.',
    ['Hi everyone. You look like the fun table. What are we celebrating?', 'I need a group decision. Is this song good or bad?', 'How do you all know each other?'], 'Give each friend one sentence. If her friends like you, it gets easy.', 'Be good company for the group. Do not try to cut her out.',
    'They make space or ask who you are.', 'They close the circle. "Have a great night, all of you."', '"Who is the troublemaker here?"', 'Say cheers to the table.', 'walk up to a group'),
  A(4, 'Say you like talking to her', 'A woman you are clearly enjoying', 'Tell her, while it is going well.', 'You said it clearly. No joke to hide behind.',
    ["I'm really enjoying this.", 'I like you. You are easy to talk to.', 'I was going to play it cool, but I would like to see you again.'], 'Say it, then be quiet. Let her answer.', 'Say it like a fact, not like a question.',
    '"Me too", a big smile, she comes closer.', '"You are sweet" and she changes the subject. Stay kind, let it go.', '"That is all. I just wanted you to know."', 'Say "this was fun".', 'say what you feel'),
  A(4, 'Ask for her number', 'A woman you had a good chat with', 'Ask at the best moment.', 'You asked. Her answer does not change your win.',
    ["I'd like to see you again. What's your number?", "I'm enjoying this. Can I take you for coffee this week?", 'Give me your number and I will send you that song.'], 'Yes: send her a text right there so she has yours. "Instagram?" is also a yes.', 'Ask right after a laugh. Hand her the phone and relax.',
    'She takes the phone, or asks when.', '"I don\'t give my number." Smile: "No problem, it was lovely meeting you." Ask only once.', '"I am bad at goodbyes, so: can I have your number?"', 'Ask for her Instagram.', 'ask'),
  A(4, 'Take a no well', 'Someone you think will say no', 'Ask a woman you like for her number, or ask a stranger for something silly. Get a real answer.', 'Whatever they said, you left with a smile.',
    ['I know the answer might be no, but can I take you for coffee?', 'This is a long shot. Would you like to get a drink some time?', 'Can I have one of your fries? I had to ask.'], 'No: "Fair enough. Have a great evening." Yes: well, now you have a date.', 'Feel your feet on the ground after the no. You are still fine.',
    'A no with a smile still means you did it well.', 'Any no, "maybe" or silence means no. Never ask twice.', '"Respect. Take care."', 'Ask a waiter for a free dessert.', 'be free of the fear'),
  A(4, 'Go now, not some day', 'A woman you just met, chat going well', 'Suggest something small together, right now.', 'You suggested one small thing for right now.',
    ['I am getting a coffee from there. Come with me?', 'There is a good dessert place two doors down. Ten minutes?', 'Let us walk to the end of the street and back.'], 'Yes: keep it short and public. No time: "Then another day. What is your number?"', 'Make it short and easy to refuse.',
    'She says yes, or offers another time.', '"I should get back." That is a no. Say it was nice.', '"I am hungry. Are you hungry?"', 'Move together to a better spot nearby.', 'lead'),
  // 6. Make it real
  A(5, 'Text her', 'Someone whose number you have', 'Send one text about something you two laughed about.', 'You sent one message, then put the phone away.',
    ['Survived the complicated coffee?', 'I just walked past the place where you laughed at me.', 'It is Koach. The one with the terrible fries joke.'], 'She answers: two or three fun messages, then suggest a day.', 'Same day is fine. One message, no chasing.',
    'She answers with a joke or a question.', 'One-word answers, or nothing after two tries. Let it go.', '"Tell me one good thing about your day."', 'No number yet? Text an old friend and make a plan.', 'keep it alive'),
  A(5, 'Go one level deeper', 'A woman you have talked to for a while', 'Share something real first, then ask her.', 'You shared something that matters to you.',
    ['I work alone, so talking to new people is the best part of my week.', 'What would you do if nobody would judge you?', 'What are you proud of that nobody asks about?'], 'Listen, do not fix it. "I get that." Then one thing from your life.', 'Real, not heavy. Not your ex, not your problems.',
    'She tells you something she does not tell everybody.', 'She keeps it light. Follow her.', '"I like how you think about that."', 'Share one small honest thing.', 'build trust'),
  A(5, 'Ask her out properly', 'A woman who gave you good signs', 'Ask with a day, a time and a place.', 'You said a day, a time and a place.',
    ['Friday, 8 PM, drinks in Indiranagar. Come with me.', 'You said you love dosa. Saturday morning, my favourite place?', 'I want to take you out. Wednesday or Friday?'], 'Yes: "Great, I will text you the place." She is busy and gives no other day: that is a soft no.', '"Some time" never happens. Be exact.',
    'She says yes or offers another day.', '"I will let you know." Say "sure", and do not push.', '"I would like to take you out. Properly."', 'Ask her which food she loves most.', 'make a plan'),
  A(5, 'Go on the date', 'Your date, or a woman you are getting to know', 'Two places, sit side by side, flirt early.', 'You told her one thing you find attractive about her.',
    ['I was looking forward to this.', 'There is a place next door I want to show you.', 'I would like to kiss you. Would you like that?'], 'If she stays close when you sit closer, good. Want more? Ask. A clear yes is the sexy part.', 'Have fun yourself. You are also finding out if you like her.',
    'She comes closer, touches you, stays longer.', 'She moves back, goes quiet, or has had too much to drink. Slow down, get her home safe.', '"What made you say yes to this?"', 'No date yet? Invite any friend out and lead the evening.', 'enjoy a date'),
  A(5, 'All of it', 'The woman you would not have dared to talk to on day 1', 'Start, talk, flirt, tell her, ask. Your own way.', 'You went, and you were yourself.',
    ["Hey. I had to come and say hi. I'm Koach.", 'You look like someone I would like to know.', 'I had a perfect line. Then you smiled.'], 'You know this. Her answer has your next line in it.', 'Nothing. Forget the steps and enjoy her company.',
    'You both forget the time.', 'You know the signs now. Leave kindly.', '"My mind just went blank. Your fault."', 'Go back to the approach you liked most.', 'walk up to anyone'),
];

export const HER = [['warm', 'Warm'], ['normal', 'Normal'], ['cold', 'Not interested']];
export const apAt = (s) => Math.min(APPROACHES.length, Math.max(0, s?.approach?.at || 0));
// Average fear of the first and the last few approaches, once there is enough to compare.
export function fearChange(log) {
  const f = (log || []).filter((e) => e.fear).map((e) => e.fear);
  if (f.length < 6) return null;
  const avg = (l) => Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10;
  return { first: avg(f.slice(0, 3)), last: avg(f.slice(-3)) };
}
// Each point once. picks: the lines you chose on the page; without them, two different ones each time.
const OPEN = ['I am with you. Shoulders down. Long breath out.', 'Okay, just us two. Breathe in. And out, slowly.', 'Look up. Slow down your walk. Breathe out.', 'You are ready enough. Relax your jaw and your shoulders.'];
let turn = 0;
export function approachScript(a, picks = []) {
  const plain = (t) => t.replace(/ \.\.\. /g, ' ');
  const k = turn++, own = picks.length > 0;
  const lines = own ? picks : [a.say[k % a.say.length], a.say[(k + 1) % a.say.length]];
  const lead = own ? ['Your first line.', 'Your second one.', 'And the last one.'] : ['Try this line.', 'Or this one.'];
  return { name: a.name, line: lines[0], steps: [
    { say: OPEN[k % OPEN.length], wait: 5 },
    { say: a.goal, wait: 6 },
    { say: a.focus, wait: 9 },
    ...lines.map((l, i) => ({ say: `${lead[i]} ${plain(l)}`, wait: 6, line: l })),
    { say: 'Earphones out now, so she gets all of you. Three. Two. One. Go.', wait: 0 },
  ] };
}

// "My mind went blank": what is happening right now -> something to say.
export const BLANK = [
  ['quiet', 'It went silent', 'Smile first. Silence feels longer to you than to her.', ['My mind just went blank. Your turn to ask me something.', 'Okay, new topic. What is the best thing you ate this week?', 'Wait, go back to what you said before. I liked that.', 'What are you looking forward to this month?', 'I had a good question. Then you smiled.', 'Two truths and a lie. You start.']],
  ['short', 'Her answers are short', 'Give her something of yours, once. Still short? Leave kindly.', ['I am the opposite, actually. I plan everything and then do nothing.', 'I will go first, then. The best part of my week was this coffee.', 'Would you rather be at the beach or in bed right now?', 'You look busy. I will let you get back to it. Nice meeting you.']],
  ['start', 'I don\'t know how to start', 'Look around. Name one thing. That is your line.', ['Hi. I\'m Koach.', 'What did you order? It looks good.', 'Quick opinion: this one, or this one?', 'I like this song. Do you know it?', 'You look like you know this place. What should I try?', 'Hey, I wanted to come and say hi.']],
  ['job', 'She told me her job', 'Do not say "nice". Ask how it feels.', ['What is the best part of it?', 'What do people always get wrong about your job?', 'Did you choose it, or did it choose you?', 'What would you do if you did not have to work?', 'So who annoys you more, your boss or your clients?', 'What is the strangest thing that happened to you at work?']],
  ['where', 'She told me where she is from', 'Everyone has a story about home.', ['What do you miss most from there?', 'What should I eat if I go there?', 'What was it like growing up there?', 'Bangalore: love it, or just the weather?', 'Teach me one word from there.', 'When you go home, what is the first thing you do?']],
  ['me', 'She asked about me', 'One fact, one feeling, then back to her.', ['I build apps from home. So this is my big adventure today.', 'I make apps, and I try to talk to people who are not screens.', 'I used to do public speaking for fun. You make me more nervous.', 'Right now? I am trying to meet more interesting people. So far, so good.', 'I will tell you, but first guess.']],
  ['flirt', 'I want to flirt now', 'Only if she is already smiling. Say it slower.', ['I like this. I like you.', 'Careful, I am starting to enjoy this.', 'Are you always like this, or am I special?', 'You have a very distracting smile.', 'I should go back to my table. I do not want to.', 'You are trouble. The good kind.']],
  ['wrong', 'I said something stupid', 'Laugh at yourself. It is over in two seconds.', ['That sounded much better in my head.', 'Can I try that sentence again?', 'Wow. I am going to think about that at 3 AM.', 'Sorry, that came out wrong. What I meant is...', 'Pretend I said something charming.']],
  ['test', 'She is teasing or testing me', 'Do not defend. Agree and make it bigger.', ['Yes, and it gets worse.', 'You found out. I will need you to keep it secret.', 'I say that to everyone. It never works.', 'I was hoping you would not notice.', 'Fair. Give me one more chance.', 'Ouch. I liked that.']],
  ['out', 'I want to leave', 'Leave warm. You can ask for her number, once.', ['I have to go, but I really liked talking to you.', "I'd like to see you again. What's your number?", "I'll let you get back to your friends. Have a great night.", 'It was lovely meeting you.']],
];

// ---------- Play time and reading time: two fixed-routine tasks in the day ----------
export const PLAY = 'play', READING = 'playread';
export const isPlayBlock = (b) => b?.routineId === PLAY || b?.routineId === READING;
export const PLAY_ROUTINES = (start) => [
  { id: PLAY, title: 'Play time', detail: 'One approach', start: `${start}:00`, end: `${+start + 1}:00`, important: false, days: [0, 1, 2, 3, 4, 5, 6] },
  { id: READING, title: 'Read for tomorrow', detail: '5 minutes in Play', start: '21:30', end: '21:45', important: false, days: [0, 1, 2, 3, 4, 5, 6] },
];
export const doneToday = (state, date) => (state?.approach?.log || []).some((e) => e.date === date && e.did);
export function nextApproach(state) {
  const at = apAt(state), n = Math.min(at, APPROACHES.length - 1), a = APPROACHES[n];
  return { ...a, n, private: a.stage >= 3, all: at >= APPROACHES.length }; // flirting and dates: never shown or spoken without a tap
}
const end = (t) => (/[.!?]$/.test(t) ? t : `${t}.`);
// open = you tapped it yourself, so the private ones may be said too (by the phone's own voice).
export function playSay(state, date, open) {
  const a = nextApproach(state);
  if (doneToday(state, date)) return 'You already did your approach today. Everything else tonight is just fun.';
  if (a.all) return 'Play time. You finished all thirty. Pick the one you liked most and go.';
  if (a.private && !open) return `Play time. Approach ${a.n + 1} is ready. Open Play, read your line, and go.`;
  return `Play time. Today is approach ${a.n + 1}: ${end(a.name)} ${a.goal} Your line: ${a.say[0].replace(/ \.\.\. /g, ' ')} Now go.`;
}
// The same woman you see on the Play page calls you out. (Order as in lib/women.js.)
const CALLS = ['Maya', 'Rhea', 'Tara', 'Zoya'];
export function playPush(state) {
  const a = nextApproach(state), who = CALLS[a.n % 4];
  if (a.all) return { title: `${who}: time to go out`, body: 'Pick the approach you liked most, and go.' };
  if (a.private) return { title: `${who}: time to go out`, body: `Approach ${a.n + 1}. Your line is ready. Open it, then go.` };
  return { title: `${who}: time to go out`, body: `${end(a.name)} ${a.goal} Say: "${a.say[0]}"` };
}
export const readSay = 'Five minutes to read. Open Play and get ready for your next approach. Then you go out knowing what to say.';

// For each approach: [chapter to read, tip to read, line categories that fit]
export const PREP = [
  [7, 'nerves', []], [9, 'body', ['cafe', 'street']], [11, 'talk', ['cafe', 'bar']], [8, 'where', ['cafe', 'street', 'opinion']], [6, 'warm', []],
  [13, 'talk', ['more']], [1, 'talk', ['guess', 'cafe']], [14, 'talk', ['react']], [13, 'nerves', ['quiet']], [1, 'talk', ['more', 'deep']],
  [15, 'charm', []], [14, 'talk', ['deep']], [3, 'charm', ['guess']], [2, 'voice', ['compliment']], [5, 'body', ['bye']],
  [16, 'charm', ['compliment']], [16, 'voice', ['tease']], [16, 'body', ['turn']], [17, 'charm', ['callback']], [12, 'nerves', ['direct']],
  [10, 'body', ['group']], [19, 'voice', ['turn']], [19, 'nerves', ['number']], [20, 'nerves', ['ask', 'number']], [18, 'talk', []],
  [21, 'talk', ['text1', 'text2']], [18, 'talk', ['deep']], [22, 'charm', ['ask']], [23, 'body', ['turn', 'compliment']], [6, 'warm', ['direct', 'cafe', 'bar']],
];

// ---------- Before, during, after ----------
// Nobody can predict her answer, so the second line fits any conversation. Three per level.
export const ANYTIME = [
  ['How is your day going so far?', 'What are you up to after this?', 'Do you come here a lot?'],
  ['What was the best part of your week?', 'What are you looking forward to this month?', 'What do you do when you are not here?'],
  ['What did you love about it?', 'What do people always get wrong about you?', 'What is something you are weirdly good at?'],
  ['You are fun to talk to. Are you always like this?', 'I like how you say exactly what you think.', 'What made you smile today?'],
  ["I'm really enjoying this.", "I'd like to see you again. What's your number?", 'I am getting a coffee. Come with me?'],
  ['What are you proud of that nobody asks about?', 'What would your perfect evening look like?', 'I like this. We should do it again.'],
];
export const TRIP = { quiet: 25, over: 180 }; // minutes after you sent your lines: silent, then forget it
export const tripMins = (state, at = Date.now()) => { const m = state?.out?.at ? (at - state.out.at) / 60000 : -1; return state?.out?.at && m > -5 && m < TRIP.over ? Math.max(0, m) : -1; }; // phone clocks can be a little behind
// Where the talk got stuck -> which "My mind went blank" lines help.
export const STUCK = [['start', 'Starting'], ['quiet', 'It went silent'], ['short', 'Short answers'], ['me', 'She asked about me'], ['test', 'She teased me'], ['wrong', 'I said it badly'], ['flirt', 'Flirting'], ['out', 'Leaving']];

// iPhone cuts a long notification title, but shows several lines of body. So a long line continues in the body, nothing else.
export function linePush(line, max = 28) {
  const t = String(line || '').replace(/ \.\.\. /g, ' ').trim();
  if (t.length <= max) return { title: t, body: '' };
  const ends = [...t.matchAll(/[.!?,] /g)].map((m) => m.index + 1).filter((i) => i >= 6 && i <= max);
  const cut = ends.length ? ends[ends.length - 1] : Math.max(t.lastIndexOf(' ', max), 0) || t.length;
  return { title: t.slice(0, cut).trim(), body: t.slice(cut).trim() };
}
