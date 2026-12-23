// Courage missions: 10 levels, 3 to choose from in each. say = words you can use as they are.
export const COURAGE = [
  [ // 1
    { text: 'Make eye contact and smile at 3 people today.', say: 'No words needed. Look, smile, keep walking.', tip: 'Hold the look for one second longer than feels normal.' },
    { text: 'Nod and say "hey" to 2 people you pass.', say: 'Hey.', tip: 'Keep walking. You do not have to stop.' },
    { text: 'Thank a shopkeeper or guard and look them in the eye.', say: 'Thanks, have a good day.', tip: 'Eye contact first, words second.' },
  ],
  [ // 2
    { text: 'Say a simple hi to 3 people: a shopkeeper, someone at the gym, a neighbour.', say: "Hi, how's it going?", tip: 'You are not starting a conversation. Just a hi.' },
    { text: 'Greet a neighbour and add one line.', say: 'Good morning. Nice weather today, no?', tip: 'Then walk on. Short is good.' },
    { text: 'Ask the person at the counter how their day is.', say: 'How is your day going?', tip: 'They hear it rarely. Most people smile.' },
  ],
  [ // 3
    { text: 'Ask 2 strangers a small question: directions, the time, a food recommendation.', say: 'Excuse me, do you know a good place to eat around here?', tip: 'People like being asked for help.' },
    { text: 'Ask someone at the gym about a machine or exercise.', say: 'Hey, how many sets do you have left?', tip: 'Wait until they are resting.' },
    { text: 'Ask someone in a café what they ordered.', say: 'That looks good. What is it?', tip: 'Say it while waiting in line.' },
  ],
  [ // 4
    { text: 'Give 1 genuine compliment to a stranger. Then walk away. That is the whole task.', say: 'Hey, those are great shoes.', tip: 'Compliment something they chose, not their body.' },
    { text: 'Tell someone at work, the gym or a shop what they did well.', say: 'You are really good at this, by the way.', tip: 'Mean it, say it, leave.' },
    { text: 'Compliment a man and a woman today, same way.', say: 'Nice jacket, it suits you.', tip: 'Same tone for both. It stops being a big deal.' },
  ],
  [ // 5
    { text: 'Start a 2-minute chat with someone at the gym or a café.', say: 'Do you come here often? I am trying to make it a habit.', tip: 'Ask, listen, ask about what they said.' },
    { text: 'Talk to someone who is also waiting somewhere.', say: 'Is it always this slow here?', tip: 'You already share something: the wait.' },
    { text: 'Introduce yourself by name to one person you see often.', say: "I see you here a lot. I'm Koach, by the way.", tip: 'You will feel strange for five seconds. Then you know someone.' },
  ],
  [ // 6
    { text: 'Record a 30-second reel talking to camera about your app. Do not post it.', say: 'I am building an app because...', tip: 'One take. Bad is fine. Nobody sees it.' },
    { text: 'Tell one stranger what you are building.', say: 'I make apps. Right now I am building one for myself.', tip: 'Then ask what they do.' },
    { text: 'Speak up once in a group: a class, a meetup, Toastmasters.', say: 'Can I add something?', tip: 'Speak in the first five minutes. It only gets harder.' },
  ],
  [ // 7
    { text: 'Post one reel. Done beats perfect.', say: 'Post it, close the app, do not check for an hour.', tip: 'Judge yourself on posting, not on likes.' },
    { text: 'Go to one event or meetup and talk to 2 people.', say: 'Hi, is this your first time here too?', tip: 'Arrive early. Small rooms are easier.' },
    { text: 'Invite a friend or gym contact for a chai or coffee.', say: 'I am getting a chai after this. Want to join?', tip: 'You are going anyway. They can just join.' },
  ],
  [ // 8
    { text: 'Have a friendly 2-minute chat with a woman you find interesting. No agenda.', say: 'Hey, quick question: is the coffee here good?', tip: 'If she is busy or gives short answers, smile and leave. That is a win too.' },
    { text: 'Give a woman you find interesting one honest compliment about her style.', say: 'Hey, I like your style. Have a good day.', tip: 'Say it, then go. No waiting for an answer.' },
    { text: 'Ask a woman for an opinion while you both wait somewhere.', say: 'Which one would you pick?', tip: 'Stand at an angle, not blocking her way.' },
  ],
  [ // 9
    { text: 'After a good chat, ask to stay in touch: Instagram or number.', say: 'I liked talking to you. Are you on Instagram?', tip: 'Ask once. A no is fine: "All good, nice meeting you."' },
    { text: 'Tell someone you enjoyed talking to them, and ask to do it again.', say: 'This was fun. Can we continue it some time?', tip: 'Ask at the high point, not when it dies down.' },
    { text: 'Message someone you met and suggest one clear plan.', say: 'Coffee on Saturday, 5 PM?', tip: 'One day, one time, one place.' },
  ],
  [ // 10
    { text: 'Invite someone you connected with for coffee.', say: 'I would like to take you for a coffee. Saturday?', tip: 'Be clear that you like them. Clear is kind.' },
    { text: 'Ask out someone you find interesting, in person.', say: 'I would kick myself if I did not ask. Coffee this week?', tip: 'Whatever the answer, you did the hardest rep there is.' },
    { text: 'Plan a small get-together and invite 3 people.', say: 'I am having a few people over on Sunday. Come?', tip: 'Hosts never have to approach. People come to them.' },
  ],
];
export const LADDER = COURAGE.map((l) => l[0].text);

// Full details for a day's rep. Old saved reps only have the text.
export function missionOf(c, level = 1) {
  if (!c) return null;
  const lvl = c.lvl || level;
  const list = COURAGE[lvl - 1] || COURAGE[0];
  return (Number.isInteger(c.i) && list[c.i]) || COURAGE.flat().find((m) => m.text === c.text) || { text: c.text, say: '', tip: '' };
}
