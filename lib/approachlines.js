import { APPROACHES, ANYTIME, BLANK, PREP } from './approach';
import { LINES, mixed, isJoke } from './lines';
import { STEPS } from './play';

// New lines for each of the 30 approaches, on top of everything else in the app.
const MORE = [
  ['Good morning!', 'Hey, nice day, right?', 'Hi. Love your energy today.', 'Hello! That is it. Just hello.', 'Hey, happy Friday. Or whatever day it is.', 'Hi, how is your evening going?'],
  ['Which way is the metro from here?', 'Is there a good place to eat around here?', 'Do you know if they take UPI?', 'Is this seat free?', 'Is it going to rain, do you think?', 'Do you know what time they open tomorrow?', 'Which one is faster, this line or that one?'],
  ['Is it any good? I trust strangers more than menus.', 'You saved me. I would have waited in the wrong line all day.', 'Good choice. I always order the wrong thing.', 'This weather makes everyone nicer, no?', 'I come here to work, and then I only drink coffee.', 'That dog is having a better day than all of us.', 'They play the same song every day. I know all the words now.'],
  ['Can I ask you something? Is this place always this full?', 'You chose fast. I need your confidence. What is good here?', 'I am between these two. You decide my fate.', 'Is that the cold coffee? Worth it?', 'I need a gift for my sister. Is this nice, or very bad?', 'You look like you have good taste in books. One tip for me?', 'What is that? It looks much better than mine.'],
  ['I am Koach. And you are?', 'We should do names. I am Koach.', 'I can\'t keep calling you "the coffee girl" in my head. What is your name?', 'I am Koach. I am very good with names for about ten seconds.', 'Before you run away with my secret order, what is your name?', 'That is a beautiful name. Who chose it?', 'Nice to meet you. I will remember that one.'],
  ['Wait, how did that happen?', 'And what did you do then?', 'Is that a good thing or a bad thing?', 'How long have you been doing that?', 'What was the hardest part?', 'You said that very fast. There is a story there.', 'Who got you into that?', 'Would you tell a friend to do it?'],
  ['You are either waiting for someone or hiding from someone.', 'That laptop has seen some deadlines. What are you working on?', 'You look like a person with a secret talent. What is it?', 'Big bag. Travelling, or moving out?', 'You smiled at your phone. Good news, or a good meme?', 'You look too relaxed for a Monday. What is your secret?', 'I guess you are from the south. Close?'],
  ['No way. I tried that once and it was a disaster.', 'I like that. I am the opposite, I need a plan for everything.', 'That is my dream. What does it really feel like?', 'Same here. I thought I was the only one.', 'I work from home, so this café is my office party.', 'I moved a lot, so "home" is a hard question for me. And you?', 'I respect that. I would have given up on day two.'],
  ['...So. Tell me something good.', 'I like that we can be quiet. Okay, one question.', 'What were you just thinking about?', 'If you were not here right now, where would you be?', 'What is the last thing that made you laugh?', 'Quick one: tea or coffee? And be careful, this matters.', 'I had a question, and now I am only looking at you.'],
  ['What is something you could talk about for an hour?', 'What did you want to be when you were ten?', 'What is the best thing about your week so far?', 'Which place in this city feels like yours?', 'What do your friends always ask you for help with?', 'What are you learning right now?', 'What would you do with one free month?', 'Wait, go back. You said something interesting before.'],
  ['I once waved back at someone who was not waving at me. For very long.', 'Yesterday I had a full talk with someone on mute. Ten minutes.', 'I went to the gym once this month. They still say welcome back.', 'I tried to cook for my family. We ordered food.', 'So I am late, I am running, and I get on the wrong bus.', 'My neighbour thinks I am a different person. It has been two years. It is too late now.', 'Has something like that ever happened to you?'],
  ['How did you feel when you got there?', 'Were you scared, or excited?', 'What did you miss the most?', 'When did you know it was the right choice?', 'Is that a happy memory for you?', 'What did it change for you?', 'You light up when you talk about that.'],
  ['You are the friend who always knows a place.', 'You had a rebellious phase. I can see it.', 'I think you are shy for five minutes, and then nobody can stop you.', 'You are the oldest child. You have the look.', 'You read the menu before you go to the restaurant. Right?', 'You are the calm one, until someone drives badly.', 'Okay, your turn. What do you think I do?'],
  ['I have a theory about you. ... I will tell you later.', 'There is one thing I want to know. ... Are you always this honest?', 'I almost did not come over. ... I am very glad I did.', 'You know what is rare? ... People who really listen.', 'Say that again. ... Slowly. I liked it.', 'I was having a normal day. ... And then this.'],
  ['I should go before I tell you all my stories.', 'I have to run. You made my day better.', 'My friends are waiting. They will not believe how nice this was.', 'I am going to leave now, while I am still interesting.', 'It was really good to meet you. Enjoy your book.', 'I would stay longer, but I promised myself to be on time once this year.'],
  ['You have a great laugh. I had to say it.', 'You explain things so well. I could listen to you for an hour.', 'I like your style. It looks like you, not like Instagram.', 'You are very easy to talk to. That is rare.', 'You were so kind to that waiter. I noticed.', 'You have calm energy. I need some of that.', 'I like how sure you are about small things.'],
  ['You like that song? And I was starting to like you.', 'You are trouble. I can tell by the coffee.', 'That is the worst opinion I have heard today. Tell me more.', 'You walk so fast. Is somebody chasing you?', 'You are lucky you are charming.', 'I can\'t believe you have never seen that film. I need a minute.', 'We can\'t be friends. You put ketchup on that.', 'Careful, you almost smiled.'],
  ['You are making it hard to think.', 'I forgot what I was saying. Your fault.', 'Do not look at me like that. I will forget my own name.', 'There. That smile. Do it again.', 'I am not staring. I am listening with my eyes.', 'What is that look for?'],
  ['So that is your second bad decision today.', 'Do I need to explain it again, like the coffee?', 'Ah, the famous five minutes of yours.', 'I am still not over what you said about pizza.', 'You owe me a story, remember?', 'This is our second fight. We are doing well.'],
  ['Hi. I will be honest, I just wanted to meet you.', 'I was on my way out, and then I saw you.', 'I do not do this often, but you looked like someone worth being nervous for.', 'Hey, I think you are beautiful, and I wanted to say it like a normal person. I\'m Koach.', 'I have no clever question. I just wanted to say hi to you.', 'You walked by, and I lost my train of thought. I\'m Koach.', 'I told myself to be brave today. So: hi.'],
  ['Who here gives the worst advice?', 'I need one honest table. Which of us is dressed worse, me or my friend?', 'How long have you all known each other?', 'Is this a birthday, or do you always have this much fun?', 'I\'ll steal one minute, then you get your evening back.', 'May I borrow your friend for a moment? I\'ll bring her back.', 'Who is the funny one? Be honest.'],
  ['This is the best talk I have had all week.', 'I like how your head works.', 'I came for coffee, and I got lucky.', 'I would like to know you better.', 'I am having a really good time with you.', 'I like you. I wanted to say it, not hint it.'],
  ['I want to hear the end of that story. Can I have your number?', 'Let us not leave this to luck. What is your number?', 'You owe me a coffee tip. Text it to me?', 'Can I call you this week? I would like to take you out.', 'Put your number here, and I will send you that place.', 'I have to go, but I don\'t want this to be the only time. Your number?', 'Instagram is fine too. I promise not to like photos from 2019.'],
  ['You can say no, but I would hate not asking. Coffee some day?', 'I know this is out of nowhere. Would you go out with me?', 'Any chance I can take you for a drink?', 'No worries at all. It was nice meeting you.', 'That is fair. Have a great evening.', 'Thank you for being honest. Take care.', 'Worth asking. Enjoy your day.'],
  ['The best ice cream is two streets away. Ten minutes?', 'It is too loud here. Walk with me to the corner?', 'I need food, and you have good taste. Come.', 'Let us get a coffee and continue this argument.', 'There is a nice bookshop next door. Show me your favourite.', 'I have twenty minutes. Spend them with me?', 'Not now? Then another day. What is your number?'],
  ['I found a coffee more complicated than yours. I thought of you.', 'Important question: was I right about the song?', 'Home safe? I am still laughing about the bus story.', 'Today was boring. You should have been there.', 'I listened to your song. Okay. You win.', 'This is more fun face to face. Thursday?', 'I told my friend about your pizza opinion. He is worried too.', 'Tell me your best and worst moment of today.'],
  ['When do you feel most like yourself?', 'What is something you have changed your mind about?', 'Who do you call when something great happens?', 'What did your family teach you that you still do?', 'What are you a little afraid of, but want to do anyway?', 'I am trying to be braver this year. This talk is part of it.', 'What would make this a good year for you?'],
  ['I want to take you to my favourite place. Saturday, 7?', 'Thursday after work, one drink. If it is bad, I pay. If it is good, I also pay.', 'Dinner on Friday? I know a small place with very good food.', 'You choose the day, I choose the place.', 'You said you paint. There is an exhibition on Sunday. Come with me?', 'Coffee tomorrow at 5, Church Street?', 'Let us do this properly. You, me, Wednesday, 8 PM.'],
  ['You look amazing. I am glad I dressed up.', 'I was nervous on the way here. It is getting better.', 'What were you like at school?', 'Come, sit on this side. I can\'t hear you from there.', 'One more place? I know the best dessert near here.', 'I like being here with you.', 'Give me your hand.', 'I had a really good time. I want to do this again.'],
  ['I almost walked past you. That would have been a mistake.', 'Hi. You look like the best part of this place.', 'I would like to buy you a coffee and find out who you are.', 'I have ten minutes, and I want to spend them talking to you.', 'You are exactly the person I was hoping to be brave for.', 'Hey. I don\'t know you yet. That is the problem.'],
];

const clean = (l) => String(l).replace(/^[~§]\s*/, '').trim(); // ~ = joke, § = from the book: marks only for us
const cat = (id) => { const g = LINES.find((x) => x[0] === id); return g ? [g[1].replace(/^\S+\s/, ''), mixed(g[2])] : null; };
const blank = (id) => { const b = BLANK.find((x) => x[0] === id); return [b[1], b[3]]; };
const chap = (...ids) => ['From the chapters', ids.flatMap((i) => STEPS[i].lines)];
const jokes = () => LINES.flatMap((g) => g[2]).filter(isJoke);

// Every tab: [id, name, groups]. A group: [name, lines]. Each line shows once per tab.
export function lineTabs(n, favs = [], carry = '') {
  const a = APPROACHES[n];
  const tabs = [
    ['this', 'For this one', [['Best for this approach', [...(carry ? [carry] : []), ...a.say, ...MORE[n]]]]],
    ['more', 'More like this', [['Works any time', ANYTIME[a.stage]], ...PREP[n][2].map(cat), chap(PREP[n][0] < 24 ? PREP[n][0] : 6)]],
    ['start', 'Start', [cat('cafe'), cat('street'), cat('bar'), cat('opinion'), cat('direct'), cat('group'), cat('reel'), blank('start'), chap(7, 8, 9, 10, 11, 12)]],
    ['talk', 'Keep talking', [cat('more'), cat('react'), cat('guess'), cat('deep'), blank('job'), blank('where'), blank('me'), ['Works any time', ANYTIME.slice(0, 3).flat()], chap(0, 1, 2, 13, 14, 15, 18)]],
    ['quiet', 'Went quiet', [cat('quiet'), blank('quiet'), blank('short'), blank('wrong')]],
    ['flirt', 'Flirt', [cat('compliment'), cat('tease'), cat('turn'), cat('callback'), blank('flirt'), blank('test'), chap(3, 16, 17, 23)]],
    ['joke', 'Jokes', [['Jokes', jokes()]]],
    ['ask', 'Ask her out', [cat('number'), cat('ask'), chap(19, 22)]],
    ['text', 'Text', [cat('text1'), cat('text2'), cat('app'), chap(21)]],
    ['leave', 'Leave', [cat('bye'), cat('no'), blank('out'), chap(5, 20)]],
    ...(favs.length ? [['fav', 'My best', [['My best', favs]]]] : []),
  ];
  return tabs.map(([id, name, groups]) => {
    const seen = new Set();
    return [id, name, groups.filter(Boolean).map(([g, list]) => [g, list.filter((l) => l && !seen.has(clean(l)) && seen.add(clean(l)))]).filter((g) => g[1].length)];
  });
}
export const allLines = () => new Set([...APPROACHES.flatMap((a) => a.say), ...MORE.flat(), ...ANYTIME.flat(), ...BLANK.flatMap((b) => b[3]), ...LINES.flatMap((g) => g[2].map(clean)), ...STEPS.flatMap((s) => s.lines)]).size;
export const cleanLine = clean;
