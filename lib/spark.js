// Spark: one whole conversation, both sides, from hello to asking her out.
// The six steps and the drills follow the structure of the handbook (chapters 9-29) in our own words. Every line here is ours.
// Left out on purpose: hidden commands, secret gestures, made-up stories and ways to talk past a no.
export const RUNGS = [
  { id: 'hello', name: 'Hello', goal: 'Become a normal, friendly person in her day.', how: ['Smile first. Speak within three seconds.', 'Say something true about this place. Ask one easy thing.', 'Stand a little to the side, not in her way.'], up: 'She answers and turns towards you.', down: 'Short answer, eyes back on her phone. Say "have a good one" and go.', book: 'Ch 15 to 18' },
  { id: 'friend', name: 'Friend', goal: 'Find out one interesting thing about her.', how: ['Ask, then ask about her answer. That second question matters most.', 'Give a little back: one line about you each time.', 'Stuck? CHARM: Career, Home, Ambitions, Recreation, Mind.', 'Use "we" and "us" early.'], up: 'Longer answers. She asks you something.', down: 'You do all the work for a minute. Wrap up kindly.', book: 'Ch 19 and 20' },
  { id: 'tease', name: 'Tease', goal: 'Move from polite to playful.', how: ['Tease a choice, like her order. Never her body.', 'Body says yes, words say maybe.', 'Pretend she is the one flirting with you.', 'Invent a silly story and let her join in.'], up: 'She laughs, teases back, plays with the story.', down: 'She looks confused. Drop it and ask a friendly question.', book: 'Ch 21' },
  { id: 'closer', name: 'Closer', goal: 'From facts to feelings.', how: ['Use a bridge: link what she just said to a feeling, then ask.', 'Give your own answer too. Be a little open.', 'Full attention: her face, no phone, slow nods.', 'Speak slower and a little lower.'], up: 'She shares something personal. She holds your eyes.', down: 'She jokes it away. Go back to teasing.', book: 'Ch 24 and 25' },
  { id: 'heat', name: 'Heat', goal: 'Let both of you feel the attraction.', how: ['Say plainly that you like her. It is hotter than any trick.', 'Use words you can feel: warm, slow, close, pull, linger.', 'Pause before the best word. Hold her eyes for two seconds.', 'Touch only if she touches first or leans in. Hand or arm, one second.'], up: 'She leans in, slows down, touches your arm, smiles and looks at your lips.', down: 'She leans back or changes the subject. Smile, give space, go one step down.', book: 'Ch 26 and 27' },
  { id: 'ask', name: 'Ask', goal: 'Ask while it is still fun.', how: ['Say what you enjoyed, then one clear plan: place and day.', 'Hand her your phone. Or ask for Instagram.', 'Anything except a happy yes means no. Smile and thank her.', 'Leave first, at the high point.'], up: 'She types her number and adds a joke.', down: '"Maybe" or "I am busy". Say "no problem, it was nice meeting you".', book: 'Ch 18 and 31' },
];
export const RUNG_NAME = Object.fromEntries(RUNGS.map((r) => [r.id, r.name]));

// Whispered between the steps in your ear. Two versions, so it does not sound the same every time.
export const CUES = {
  friend: ['She answered? Good. Now be curious.', 'Nice start. Find out one thing about her.'],
  tease: ['If she smiles, get playful.', 'Good. Now tease her a little.'],
  closer: ['If she teases back, slow down and go deeper.', 'She is enjoying this. Ask something real.'],
  heat: ['If her eyes stay on you, lower your voice.', 'Softer now. Let her feel it.'],
  ask: ['Good moment. Ask while it is warm.', 'Now ask her. Simple and clear.'],
  start: ['Shoulders down. Breathe out. Walk over and smile.', 'Look up. Slow steps. Smile first.'],
  end: ['Happy yes? Give her your phone. Not sure? Say no problem, and smile. You did great.', 'If she says yes, hand her your phone. If not, thank her and leave smiling. That was brave.'],
  more: ['Still talking? Lovely. Keep going.', 'She is staying. So are you.'],
  bye: ['This is a good place to stop. Go while it is still fun.', 'Leave now, at the best part. She will think about you.'],
  leave: ['If she gives short answers, wish her a nice day and go. That is a win too.'],
};

// She wants to stay longer: more to say after the plan is made. Works anywhere.
export const LONGER = [
  ['friend', 'What is something small that made you happy this week?'], ['friend', 'Who is the funniest person you know?'], ['friend', 'What did you believe as a kid that was completely wrong?'], ['friend', 'Which place in this city feels like yours?'],
  ['tease', 'Tell me your worst habit. I will pretend to be shocked.'], ['tease', 'If we were in a film, what would be about to happen now?'], ['tease', 'You are smiling again. I am taking the credit.'],
  ['closer', 'What do your friends come to you for?'], ['closer', 'When did you last do something for the first time?'], ['closer', 'What do you find romantic, really? Not the film version.'], ['closer', 'Have you ever just clicked with someone? What did it feel like?'],
  ['heat', 'I keep losing my words when you look at me like that.'], ['heat', 'Time goes slowly next to you. I like it.'], ['heat', 'There is a pull here. I think you feel it too.'],
];

// Every scene: [step, you, her]. mins = about how long; short = no time or no privacy for Heat.
const S = (id, name, group, tip, talk, short) => ({ id, name, group, tip, short: !!short, talk: talk.trim().split('\n').map((l) => { const [r, you, her] = l.split('|').map((x) => x.trim()); return { r, you, her }; }) });
export const SCENES = [
  S('cafe', 'Café', 'Sit and stay', 'Speak from your table or in the queue. Never sit down before she says yes.', `
hello | Hi. That looks better than my order. What is it? | Oh, this? It is the hazelnut one.
friend | Hazelnut. Is that your usual, or are you being brave today? | Ha, my usual. I come here most weekends.
friend | What makes you pick this place every time? | It is quiet. I can sketch here.
friend | You sketch? What do you like drawing most? | People, mostly. Strangers who sit still.
tease | So I sat still for ten minutes and nobody drew me. I am a little hurt. | Maybe you were not interesting enough!
tease | Wow. We just met and you are already breaking my heart. You owe me a drawing now. | Okay, okay. A very small one.
closer | When you draw someone, do you see things other people miss? | I think so. You can see when somebody is hiding something.
closer | I like that. What did you see in me when I walked up? | Hmm. A bit nervous. But warm.
heat | True, both. You have a way of looking at people. It pulls me in, and I do not want to rush off. | You are quite direct, you know.
heat | Only when something feels this good. Is it okay that I said it? | Yeah. It is nice, actually.
ask | I want more of this, slowly, over dinner. Thursday, the small Italian place nearby. Can I have your number? | Thursday works. Give me your phone.`),
  S('cowork', 'Co-working space', 'Sit and stay', 'You will meet again. Keep it light the first time and never interrupt headphones.', `
hello | Hi. Quick survey: is the coffee machine always this angry? | Always. You have to hit it on the side.
friend | You sound like an expert. How long have you worked here? | Three months. I do product design.
friend | What are you making right now that you actually enjoy? | A meditation app. Which is funny, because I am so stressed.
tease | A stressed person selling calm. That is the best thing I have heard this week. | Do not tell my users!
tease | Your secret costs one coffee. I do not make the rules. | That is blackmail.
closer | Let me ask you something real. When do you truly switch off? | Honestly? When I dance. Alone, in the kitchen.
closer | I love that. For me it is late drives with one good song. What plays in your kitchen? | Old Bollywood. Very loud.
heat | Now I have that picture in my head, and it is a very good one. You light up when you talk about it. | Stop, I am blushing.
ask | Let us leave the laptops here one evening. Drinks on Friday, and you pick the song? | Friday, after seven. Deal.`),
  S('gym', 'Gym', 'Sit and stay', 'Only between sets or near the exit. Never about her body.', `
hello | Hey, are you using this bench, or just keeping it warm for me? | Ha, one more set. Then it is yours.
friend | Take your time. Are you training for something? | A 10K in February. My first one.
friend | Your first! What made you say yes to that? | My sister dared me.
tease | So you are running ten kilometres because you cannot say no to a dare. Good to know. | That sounds dangerous when you say it.
tease | Relax. I will save my dare for later. | Now I want to know.
closer | What do you feel in the last minute, when your legs want to stop? | Weirdly alive. Like I am proving something.
closer | I know that feeling. It is why I keep coming back. | Same. Nobody gets it.
heat | I like that fire in you. It is very attractive. | Oh. Thank you.
ask | Here is my dare: smoothies after your next workout, with me. Saturday morning? | Okay, dare accepted.`),
  S('street', 'Street', 'Short and light', 'Come from the front, stop at arm\'s length, let her keep walking if she wants.', `
hello | Excuse me, this is random. I saw you and I would be annoyed all day if I did not say hi. | Oh! Hi. That is sweet.
friend | I am on my way to get coffee. Are you out for fun or on a mission? | A mission. I need a gift for a friend.
friend | Is she easy to buy for, or impossible? | Impossible. She has everything.
tease | Then buy her nothing and say it is modern art. | She would actually believe that!
tease | See, we make a good team. Two minutes and the problem is solved. | Terrible team. But funny.
ask | I have to go, and I would like to hear how the gift went. Can I have your number, and we get coffee this week? | Sure. Text me first, so I have yours.`, 1),
  S('mall', 'Mall', 'Short and light', 'Ask for a real opinion. Do not follow her from shop to shop.', `
hello | Hi, can I borrow your taste for ten seconds? This shirt or this one? | The blue one. Definitely.
friend | You decided so fast. Do you work in fashion, or are you just good at this? | Just bossy. I work in a bank.
friend | A bossy banker. What is the best part of your day there? | Lunch. And the old uncles who bring sweets.
tease | So people bring you sweets and you call it work. I chose the wrong job. | You need the uniform for it.
tease | Careful. If you keep dressing me and feeding me, people will think we are together. | Slow down, blue shirt.
closer | Fair. What do you do when nobody needs you to be sensible? | I take the train somewhere with no plan.
heat | That is my kind of trouble. There is something about you, calm outside and wild inside. I like it. | You noticed that quickly.
ask | Help me test the shirt. Dinner on Saturday, and I will wear it. Can I have your number? | Only if you iron it.`),
  S('grocery', 'Grocery store', 'Short and light', 'One light question at the shelf. Then let her shop.', `
hello | Excuse me, serious question. How do I know if this avocado is ready? | Press it here. See? Not yet.
friend | You just saved my dinner. Do you cook a lot? | Every Sunday. It is my therapy.
friend | What do you make when you want to impress someone? | My mother's biryani.
tease | Biryani on the first question? You move fast. | I did not offer you any!
tease | I heard an offer. My ears are very hopeful. | Your ears need help.
ask | I would love to trade: your biryani secret for the best filter coffee in this area. Can I text you? | Ha. Okay, for the coffee.`, 1),
  S('pub', 'Pub or bar', 'Night out', 'Say hi to her friends too. If either of you is drunk, only be friendly.', `
hello | Hi. I need a fair judge. Is this the best song of the night, or am I too old? | It is a classic. You are safe.
friend | Good. I am Koach. What are we celebrating tonight? | Hi, Meera. My friend quit her terrible job.
friend | That deserves a drink. What would you quit tomorrow if you could? | Waking up at six.
tease | So you are only here for one drink and home by ten. I see. | Excuse me, I am the last one to leave.
tease | Big words. I give you until eleven, then you will ask me to carry your shoes. | You wish!
closer | You laugh with your whole face. When was the last time you had a night you did not want to end? | Goa, last year. We danced until the sun came up.
closer | Tell me the best minute of it. | Bare feet, warm sand, the music getting slower.
heat | I can almost feel it: the warm air, that slow song. I would have asked you to dance. | And I might have said yes.
heat | Then come a little closer. I want to hear you, not the speaker. | Better?
heat | Much better. I like being near you. | Me too. This is unexpected.
ask | Dance with me for one song. And before you go, put your number in my phone. I want to see you again. | One song. And yes.`),
  S('restaurant', 'Restaurant', 'Night out', 'At the waiting area or on your way out. Never while she is eating or on a date.', `
hello | Hi. You look like you know the menu. What should I not leave without trying? | The butter garlic prawns. No question.
friend | That was said with real love. Are you a food person? | I plan holidays around food.
friend | Best meal you ever travelled for? | Fish curry in a tiny place in Kochi.
tease | I was going to say airport noodles. We are not the same. | Please never say that again.
tease | Too late. You will have to educate me, one meal at a time. | That sounds like a full time job.
closer | What is it about a meal that makes you remember it for years? | The person across the table, usually.
heat | Good answer. I like long dinners like that. No hurry, soft light, someone you cannot stop looking at. | You describe it well.
ask | Let me not only describe it. Kerala food, next Wednesday, you order for both of us? | You are brave. Okay, take my number.`),
  S('concert', 'Concert or gig', 'Night out', 'Between songs or at the bar. Share the moment first.', `
hello | Tell me you felt that last song too. | Oh my god, yes. I had goosebumps.
friend | Same. Have you seen them before? | Third time. I know, I am crazy.
friend | Not crazy, loyal. Which song made you fall for them? | The slow one from the first album.
tease | The slow one? So under the boots there is a big romantic. | You have no proof.
tease | You closed your eyes in the chorus. I saw everything. | So you were watching me!
closer | Guilty. What do you feel when you close your eyes like that? | Like nothing else exists for three minutes.
heat | That is exactly it. The bass in your chest, everyone breathing together. It makes me want to stand closer to you. | Then stand closer.
heat | I am glad I spoke to you. This is my favourite part of the night. | Better than the encore?
ask | Ask me after the encore. And give me your number before we lose each other in the crowd. | Quick, before they start!`),
  S('party', 'Party or event', 'Night out', 'Easiest place. Act like the host: introduce people.', `
hello | Hi, I am Koach. I know three people here and two of them are hiding. And you? | Hi, Isha. I came with a friend who left me.
friend | Then we are a team now. How do you know the host? | We studied together. She was the wild one.
friend | And you were the good one? | I was the one who did not get caught.
tease | So you are the dangerous one with the innocent face. | I have never been so understood.
tease | New plan. If anyone asks, we met ten years ago on a secret mission in Paris. | And you still owe me a passport.
closer | Behind all that, what are you excited about these days? Really. | I am thinking of moving to the hills for a while.
closer | What would your first morning there look like? | Cold air, chai, no phone. Silence.
heat | I want to be in that picture. Warm cup, cold air, you with messy hair, no hurry. | That is a dangerous picture.
heat | I know. You are easy to imagine things with. I like that. | You are smooth, you know that?
ask | Only with you, tonight. Practice for the hills: chai at sunrise on Sunday, at the lake. Come with me? | Sunrise? Fine. Do not be late.`),
  S('park', 'Park or walk', 'Sit and stay', 'Daytime, open space. The dog is your best friend.', `
hello | Hi. Your dog just looked at me like I owe him money. What is his name? | Ha! This is Bruno. He looks at everybody like that.
friend | Hi Bruno. Who trains who in your house? | He trains me. Clearly.
friend | Do you come here every morning? | Almost. It is my only quiet hour.
tease | And then I arrive and talk. Bruno is judging me again. | He has good instincts.
tease | He likes me. You two should discuss it at home. | We will have a meeting.
closer | What do you think about in your quiet hour? | Lately? If I am living the life I wanted.
closer | That is an honest one. I ask myself the same. What would you change first? | More evenings that are not about work.
heat | I would like to be one of those evenings. You have a calm about you that I do not want to walk away from. | That is a lovely thing to say.
ask | Then let us start small. Same park, Saturday, I bring the coffee. Can I have your number? | Saturday at eight. Bruno will check your coffee.`),
  S('bookstore', 'Bookstore', 'Sit and stay', 'Talk softly, side by side at the same shelf.', `
hello | Hi. Is that one good, or is it only a beautiful cover? | I hope it is good. I judge by covers too.
friend | At least you are honest. What was the last book you could not put down? | A love story. I cried on the metro.
friend | On the metro! Did anyone give you a tissue? | An aunty gave me her whole dupatta.
tease | So your plan is to cry in public until someone nice appears. Clever. | It has never worked. Until now, maybe.
closer | What was it in the story that got you? | They waited too long to say what they felt.
closer | I hate that too. I would rather say it and look silly. | Would you, really?
heat | Yes. So: I noticed you before I noticed any book here. And I like how close we are standing. | Now I forgot which book I wanted.
ask | Take both. And let me buy you a coffee next door, now, for fifteen minutes. | Fifteen minutes. Okay.`),
  S('metro', 'Metro', 'Short and light', 'She cannot walk away, so stay friendly. One sign of boredom and you stop.', `
hello | Hi. Is this the right side for MG Road? I trust you more than the map. | Yes, four more stops.
friend | Thank you. Are you going to work or escaping from it? | Escaping! Finally.
friend | Good. What is the first thing you do when you are free? | Shoes off, music on.
tease | That is the correct answer. You passed the interview. | I did not know I applied.
ask | My stop is next, and this was the best part of my commute. Would you like to swap Instagrams? No pressure at all. | Sure, why not. Here.`, 1),
  S('bus', 'Bus', 'Short and light', 'Keep it small and kind. No personal questions about where she lives.', `
hello | Hi. Is it always this full, or am I just lucky today? | Always. Welcome to my life.
friend | You look so calm. What is your trick? | Podcasts. Murder ones.
friend | Murder, at nine in the morning? Which one should I start with? | There is one about a missing painting. It is so good.
tease | So the calm face is planning a crime. I will sit very politely. | Smart decision.
ask | I get off soon. Send me that podcast? I can give you my Instagram, and you decide. | Okay, type it here.`, 1),
  S('station', 'Station or airport', 'Short and light', 'Waiting makes people talk. Stay in open, busy places.', `
hello | Hi. Is yours delayed too, or did you come early like a responsible person? | Delayed. Two hours!
friend | Then we have time. Where are you going? | Home, to Pune. My brother is getting married.
friend | Exciting! Are you the calm sister or the one running everything? | Running everything. There is a spreadsheet.
tease | A wedding spreadsheet. I am scared and impressed. Which colour am I in? | You are not on the list!
tease | Yet. I dance very badly, it is good for the guests. | Now I want to see that.
closer | When you see him up there, what will you feel, do you think? | I will cry. He used to follow me everywhere.
heat | That was sweet, how your voice changed just now. I like this side of you. | You are making me emotional at gate six.
ask | Then let me fix it with a coffee now. And when you are back in Bangalore, a proper one. Your number? | Deal. Coffee first.`),
  S('lift', 'Lift or lobby', 'Short and light', 'Twenty seconds, small space. Only friendly, and never follow her out.', `
hello | Hi. Twelfth floor club. Do we get a badge? | Ha. We should, with this slow lift.
friend | Did you just move in, or have I been asleep for a year? | Two months now!
ask | Then welcome, two months late. I am Koach. See you around, neighbour. | Nice to meet you. See you!`, 1),
  S('apartment', 'Apartment, neighbour', 'Sit and stay', 'You share a home. Go very slowly over many small chats.', `
hello | Hi neighbour. Is your water also taking a holiday today? | Yes! Since morning. I am so annoyed.
friend | I am Koach, from the third floor. How are you surviving? | Aditi. With wet wipes and hope.
friend | What do you do when the building is working? | I teach kids music.
tease | So the tiny violin I hear at six in the evening is your fault. | They are learning! Be nice!
tease | I am very nice. I clap at my window. | That was you!
closer | What made you choose music? | It was the only thing that made my house feel happy.
ask | I would like to hear you play, not only them. Chai on the terrace on Sunday evening? | I would like that. Five o'clock?`),
  S('trip', 'On a trip', 'Night out', 'Hostel, trek or beach. Meet in the group first and tell a friend where you are.', `
hello | Hi. Are you also pretending this climb is easy? | I am dying. Do not make me talk.
friend | Good, then I will talk. Where did you come from? | Chennai. I travel alone every December.
friend | Alone! What do you love about it? | Nobody decides for me. I eat dinner at four if I want.
tease | A rebel with a four o'clock dinner. Your parents must be terrified. | They have a support group.
tease | Tonight, by law, you must eat at a normal hour. With me and the others. | By law? Show me the paper.
closer | What are you hoping to feel on this trip? | Light. Like I put something heavy down.
closer | I came for the same reason. It has started, right here. | Maybe it has.
heat | Look at that sky. It is cold, and somehow I feel warm standing next to you. | Smooth. But I feel it too.
heat | I would like to hold your hand for this view. May I? | Yes.
ask | Walk with me on the beach tomorrow, before everyone wakes up. Only us. | Knock at six.`),
];
export const GROUPS = ['Sit and stay', 'Night out', 'Short and light'];
export const sceneOf = (id) => SCENES.find((s) => s.id === id) || SCENES[0];

// What if she says something else? ok = carry on, slow = one step down, stop = be kind and go.
export const IFS = [
  ['One-word answers', 'Looks like a busy day. I will leave you to it. Have a good one!', 'stop', 'Give it two tries, not five.'],
  ['"I have a boyfriend."', 'Lucky guy. It was nice talking to you, have a great day.', 'stop', 'Believe her, always. No jokes about him.'],
  ['"I am in a hurry."', 'No problem. Have a good one!', 'stop', 'Step aside so she can pass.'],
  ['"Do I know you?"', 'Not yet. I am Koach. I just liked your energy and wanted to say hi.', 'ok', 'Smile. Give your name.'],
  ['"Do you do this with everyone?"', 'I wish I were that brave. My heart is going quite fast right now.', 'ok', 'Honest beats clever.'],
  ['"Are you flirting with me?"', 'A little. Is it working, or should I go back to the weather?', 'ok', 'Own it, and leave her a way out.'],
  ['"What do you do?"', 'I build apps that push people to live a bit more. I test them on myself first.', 'ok', 'One line, then ask her something.'],
  ['"Where do you live?"', 'Bangalore, the part with too much traffic and very good dosas. And you, are you from here?', 'ok', 'Never ask for her street.'],
  ['She laughs but says nothing', 'I will take that laugh as a yes. What are you doing here today?', 'ok', 'Laughing is a good sign. Help her with an easy question.'],
  ['She tests you: "That is a bad line."', 'Terrible, I know. My good one is at home. Let me start again: hi.', 'ok', 'Laugh at yourself for one second.'],
  ['Her friend comes over', 'Hi! I am Koach. I was just losing an argument here. Whose side are you on?', 'ok', 'Be nice to the friend first.'],
  ['The talk goes quiet', 'That was a nice silence. So, what are you looking forward to this week?', 'ok', 'Silence is fine. Count to three, then CHARM.'],
  ['"I do not give my number."', 'Makes sense. I can give you mine, and you decide.', 'slow', 'Offer once. Then talk about something else or go.'],
  ['"Maybe" or "I will see"', 'All good. You know where I get my coffee. It was lovely meeting you.', 'stop', 'Maybe means no for today.'],
  ['She steps back or looks away', 'Anyway, I have talked enough! Enjoy your evening.', 'stop', 'Her body answered. Trust it.'],
  ['She asks YOU a lot of questions', 'I will answer one, then it is my turn. Deal?', 'ok', 'Best sign of all. Go one step up.'],
  ['She touches your arm', 'Careful, now I will not be able to think.', 'ok', 'Stay still, smile, slow down. Go one step up.'],
];

// Words you can feel. Not explicit. Said openly, inside a normal sentence.
export const WARM = [
  ['pull', 'There is a pull here, and I do not want to fight it.'], ['linger', 'Some conversations make me want to linger.'], ['warm', 'Your voice is warm. I could listen for hours.'], ['slowly', 'The best evenings happen slowly.'],
  ['tempting', 'Going home early sounds sensible. Staying here sounds tempting.'], ['spark', 'I felt a spark when you laughed.'], ['close', 'I like being this close to you.'], ['craving', 'I have been craving a talk like this all week.'],
  ['breathless', 'That view left me breathless. Then you turned around.'], ['melt', 'The way you said that made me melt a little.'], ['intense', 'You have intense eyes. In the best way.'], ['delicious', 'This is a delicious way to waste an evening.'],
  ['shiver', 'That song gives me a shiver every time.'], ['wild', 'I think there is something wild behind that calm smile.'], ['surrender', 'I tried to act cool. I surrender.'], ['glow', 'You glow when you talk about it.'],
];

// Bridges: from a small topic to a feeling (their order: link, a line about you, the question).
export const BRIDGES = [
  ['Work', 'Funny, work is where I hide when I feel too much. When do you feel most like yourself?'],
  ['Food', 'Food is memory for me. One smell and I am ten again. What takes you back like that?'],
  ['A film', 'I love the scene before the kiss more than the kiss. What do you find romantic, really?'],
  ['Travel', 'I travel to feel new. When did you last feel completely alive?'],
  ['Music', 'One song can change my whole evening. Which one does that to you?'],
  ['Friends', 'My friends say I fall for people who make me curious. What pulls you to someone?'],
];

// Drills: fields are saved in your app only. count = tap to count. ways = say it out loud.
export const DRILLS = [
  { id: 'aim', name: 'Say your aim', book: 'Ch 14', mins: 1, why: 'Decide what a good evening is before you go. Say it out loud, in positive words.', fields: [['Tonight I am going to', 'talk to two women, laugh, and ask one for coffee'], ['The fun part will be', 'making someone laugh in the queue']] },
  { id: 'smile', name: 'Smile day', book: 'Ch 15', mins: 0, why: 'Smile at people all day: old, young, everyone. Look, smile, let go. Tap each time.', count: 10, unit: 'smiles' },
  { id: 'voice', name: 'Fun voice', book: 'Ch 10', mins: 5, why: 'Say the line out loud in each way. Go up and down, slow down on one word, pause.', line: 'I am really glad I came over and said hi.', ways: ['Slow and calm', 'Excited, like good news', 'Low and warm', 'Like a secret', 'Like a film trailer', 'Laughing a little', 'Very sure of yourself', 'Soft, almost a whisper', 'With a long pause in the middle'] },
  { id: 'charm', name: 'CHARM questions', book: 'Ch 20', mins: 5, why: 'Never go blank. Write one question you would really ask, for each letter.', fields: [['Career', 'What part of your work would you do for free?'], ['Home', 'What were you like as a kid?'], ['Ambitions', 'What do you want to be good at in five years?'], ['Recreation', 'What does a perfect Sunday look like?'], ['Mind', 'What did you change your mind about?']] },
  { id: 'me', name: 'Make your life sound alive', book: 'Ch 20', mins: 3, why: 'She will ask these two. Answer with joy, in two sentences, then ask her.', fields: [['What do you do?', 'I build apps. The best part is when a stranger uses one and smiles.'], ['Where do you live?', 'A noisy street in Bangalore with the best dosa in the city.']] },
  { id: 'tease', name: 'Tease back', book: 'Ch 21', mins: 5, why: 'Write a playful answer. Pretend she is flirting with you. Kind, never about her body.', fields: [['"Sorry, did I bump into you?"', 'It is fine. You could just have said hi.'], ['"I love Italian food."', 'So you want a candlelight dinner already. Slow down.'], ['"I came by metro."', 'You should have called my helicopter.'], ['"You are not my type."', 'Good. I like a challenge too.'], ['"Can you pass the sugar?"', 'That is the oldest line in the book.']] },
  { id: 'flirt', name: 'Playful day', book: 'Ch 21', mins: 0, why: 'All day, answer small moments with a joke: the shop, the lift, the chai stall. Light and kind. Tap each time.', count: 5, unit: 'playful answers' },
  { id: 'bridge', name: 'Build a bridge', book: 'Ch 25', mins: 5, why: 'Link, one line about you, then a real question. Write your own.', fields: BRIDGES.slice(0, 5).map(([a, b]) => [`From ${a.toLowerCase()} to a feeling`, b]) },
  { id: 'words', name: 'Words you can feel', book: 'Ch 26', mins: 5, why: 'Put each word in a normal sentence you would really say. Then say it out loud and slow down on the word.', fields: WARM.slice(0, 8).map(([w, x]) => [w, x]) },
  { id: 'senses', name: 'Bring it to life', book: 'Ch 27', mins: 5, why: 'Describe one beautiful evening so she can feel it. This is how stories get warm.', fields: [['What did you see?', 'Orange light on the water'], ['What did you hear?', 'Slow waves, someone laughing far away'], ['What did you feel on your skin?', 'Warm wind, cool sand'], ['What did you taste or smell?', 'Salt, and coffee'], ['Now all of it in two sentences', 'The wind was warm and the sand was cool, and nobody wanted to go home.']] },
  { id: 'signs', name: 'Read the signs', book: 'Ch 6 and 7', mins: 10, why: 'Watch two minutes of a romantic film with the sound off. What do their bodies say?', fields: [['She likes him, I see it when', 'she turns her knees to him and plays with her glass'], ['She wants to leave, I see it when', 'she looks at the door and answers with one word']] },
  { id: 'watch', name: 'An evening of watching', book: 'Ch 29', mins: 60, why: 'Sit in a café or bar for an hour. Talk to nobody if you want. Only notice.', fields: [['Who looks relaxed, and why?', 'The guy who sits back and laughs with the waiter'], ['How did two strangers start talking?', 'She asked him to watch her bag'], ['What did a "no thanks" look like?', 'Short smile, body turned away'], ['What will I copy?', 'Slow walk, open shoulders']] },
];

// A push that is small enough to say yes to.
export const LADDER = ['Go outside for ten minutes. Nothing else.', 'Smile at three people.', 'Ask one stranger a small question, like the way or the time.', 'Say one honest nice thing to someone.', 'Talk to one woman for one minute.', 'One full conversation from Spark.'];

const words = (t) => t.split(/\s+/).length;
const PACE = { slow: 1.35, normal: 1, quick: 0.75 };
// The plan for the ear. Every item: { kind: 'you' | 'her' | 'cue', text, gap } (gap = quiet seconds after it)
//  live: she whispers your line, then stays quiet while you say it and she answers. No line comes twice.
//  both: you hear the two of them talk.    turn: you hear her, then it is quiet for you, then the line to compare.
export function sparkPlan(scene, mode, pace = 'normal', seed = 0) {
  const k = PACE[pace] || 1, out = [], add = (kind, text, gap, r) => out.push({ kind, text, gap: Math.round(gap * k * 10) / 10, r });
  const sayTime = (t) => words(t) / 2.3 + 1.2, cue = (id) => CUES[id][seed % CUES[id].length];
  let step = '';
  if (mode === 'live') add('cue', cue('start'), 9, 'hello');
  scene.talk.forEach(({ r, you, her }, i) => {
    if (mode === 'live') {
      if (r !== step && step) add('cue', cue(r), 1.2, r);
      add('you', you, sayTime(you) + words(her) / 2.2 + 4, r); // you say it, she thinks, she answers
      if (i === 0) add('cue', CUES.leave[0], 1.5, r);
    } else if (mode === 'both') { add('you', you, 0.6, r); add('her', her, 0.9, r); }
    else { add('you', you, sayTime(you), r); add('her', her, 1, r); } // turn: hear it, repeat it, she answers
    step = r;
  });
  if (mode === 'live') {
    add('cue', cue('end'), scene.short ? 1 : 14, 'ask');
    if (!scene.short) {
      add('cue', cue('more'), 1.5, 'friend');
      ['friend', 'tease', 'closer', 'friend', 'closer', 'heat'].forEach((r, i) => { const l = LONGER.filter((x) => x[0] === r && !out.some((o) => o.text === x[1])); const t = l[(seed + i) % l.length][1]; add('you', t, sayTime(t) + 9, r); });
      add('cue', cue('bye'), 1, 'ask');
    }
  }
  return out;
}
export const quickLook = (scene) => { const f = (r) => scene.talk.find((t) => t.r === r)?.you; return [['Start with', f('hello')], ['Then', f('friend')], ['Play', f('tease')], ['Go deeper', f('closer')], ['Ask', f('ask')]].filter((x) => x[1]); };
// Memory cards: what she says -> what you say.
export const cardsOf = (scene) => scene.talk.map((t, i) => ({ id: `${scene.id}:${i}`, r: t.r, front: i ? scene.talk[i - 1].her : 'You see her. You walk over.', back: t.you }));
