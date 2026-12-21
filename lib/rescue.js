// Distraction resets. No AI: nothing private leaves the database.
// Each kind has many resets (shown in rotation so they don't repeat) and "make it harder next time" tips.

export const KINDS = [
  ['scroll', '📱', 'Scrolling'],
  ['tv', '📺', 'TV / videos'],
  ['urge', '🔥', 'Urge to watch porn'],
  ['think', '🌀', 'Overthinking'],
  ['tired', '😴', 'Tired / low'],
  ['avoid', '🙈', 'Avoiding a task'],
];

export const RESETS = {
  scroll: [
    ['Put the phone in another room, or face down out of reach.', 'Stand up. Drink a full glass of water.', '10 slow breaths at the window.'],
    ['Close the app. Don\'t just switch to another one.', 'Plug the phone in to charge across the room.', 'Walk back to your desk without it.'],
    ['Do 15 squats right now.', 'Splash cold water on your face.', 'Sit down and open only the task.'],
    ['Say out loud: "I\'m scrolling, not resting."', 'Put the phone in a drawer.', 'Set a 10-minute start on your task.'],
    ['Go to the balcony or a window for 2 minutes.', 'Look at something far away. Let your eyes reset.', 'Come back. One task, 10 minutes.'],
    ['Write on paper what you were looking for on the phone.', 'Most of the time it\'s nothing. Cross it out.', 'Back to the task.'],
    ['Turn the phone to grayscale (Settings → Accessibility → Display → Color Filters).', 'Grey apps are boring. Good.', 'Now start.'],
    ['Make a cup of tea or coffee, slowly, without the phone.', 'Carry it to your desk.', 'First sip = first 10 minutes of work.'],
  ],
  tv: [
    ['Switch the TV off at the plug, not the remote.', 'Leave the room for 2 minutes.', 'Drink a glass of water.'],
    ['Pause. Don\'t "just finish the episode".', 'Put the remote in another room.', 'Open your task and do 10 minutes. The show will wait.'],
    ['Stand up and stretch: arms up, touch your toes, 5 times.', 'Open a window or step outside.', 'Back to the task.'],
    ['Ask yourself: "Did I choose this, or did it choose me?"', 'If you chose it, set a 20-minute break below.', 'If not, switch it off now.'],
    ['Turn the TV off and turn on music instead.', 'Something with no words is best.', 'Start 10 minutes with the music on.'],
    ['Go for a 5-minute walk around the block.', 'No phone, no earphones.', 'When you\'re back, start before you sit on the sofa.'],
    ['Wash your face and change your T-shirt.', 'New shirt = new start to the day.', 'Go straight to your desk.'],
    ['Do 20 jumping jacks.', 'Heart rate up, TV fog gone.', 'Ten minutes on the task.'],
  ],
  urge: [
    ['Leave the room you\'re in right now.', '10 push-ups, or cold water on your face.', 'The urge peaks and fades in a few minutes if you don\'t feed it.'],
    ['Go outside. Walk to the end of the road and back.', 'Don\'t take the phone if you can avoid it.', 'Urges hate fresh air and other people.'],
    ['Take a cold shower, or at least cold water on your neck and wrists.', 'Put on clean clothes.', 'Then sit somewhere visible, not your bed.'],
    ['Name it: "This is an urge. It will pass."', 'Rate it 1–10. Wait 2 minutes. Rate it again.', 'It\'s usually lower. You don\'t have to act on it.'],
    ['Call or message a friend about anything at all.', 'Or step out and talk to someone: shopkeeper, neighbour.', 'Connection beats the urge.'],
    ['Do one hard set: 20 squats, 15 push-ups, 30-second plank.', 'Then drink water.', 'Your body just spent the energy somewhere better.'],
    ['Put the phone on charge outside your room.', 'Open the laptop on a work tab only.', 'Ten minutes on the task. The urge loses to focus.'],
    ['Read your mission (below) slowly, twice.', 'Ask: "Does this move me toward the life I want, or away?"', 'Then get up and do something with your hands.'],
    ['Eat something and drink water. Boredom and hunger look like urges.', 'Sit by a window or go out.', 'Start a small task.'],
  ],
  think: [
    ['Stop deciding. You don\'t need the perfect choice.', 'Write the next tiny action on paper.', 'Start it for 10 minutes. Nothing else.'],
    ['Brain dump: write everything in your head for 3 minutes.', 'Circle ONE thing.', 'Do 10 minutes of that one thing.'],
    ['Ask: "What would I do if I had to show progress in 1 hour?"', 'That\'s your task.', 'Start now.'],
    ['Flip a coin between your top 2 options.', 'If you feel relief or disappointment, you have your answer.', 'Go.'],
    ['Go for a 5-minute walk. Thinking works better moving.', 'Decide by the time you\'re back.', 'Then no more deciding today.'],
    ['Say out loud what you\'re stuck on, like explaining to a friend.', 'You\'ll hear the answer while talking.', 'Do the first step.'],
    ['Good enough beats perfect. Pick the plan you already have.', 'Re-planning is a way to avoid starting.', 'Start the first task on it.'],
  ],
  tired: [
    ['Tired is real. Drink water, eat something.', 'Then just 10 minutes on one thing,', 'or switch to a low-energy day: 3 things only.'],
    ['Take a real 20-minute nap. Set an alarm.', 'Wake up, water on your face.', 'Then 10 minutes on the easiest task.'],
    ['Go outside for 10 minutes of daylight.', 'Light wakes your brain up better than coffee.', 'Come back and do the smallest task.'],
    ['Lie down with legs up the wall for 5 minutes.', 'Breathe slowly.', 'Then decide: small task, or low-energy day.'],
    ['Have a coffee or tea, but no phone while you drink it.', 'Pick the easiest task on your list.', 'Easy wins still count.'],
    ['Shower and change clothes.', 'You\'ll feel 30% more awake.', 'Then one task.'],
  ],
  avoid: [
    ['It feels big, so make it tiny.', 'Open the file. Write one line.', 'That\'s it. Ten minutes.'],
    ['Ask: "What am I afraid will happen if I do this?"', 'Write it down. It\'s usually smaller on paper.', 'Do the first 2 minutes anyway.'],
    ['Do the worst part first, for just 5 minutes.', 'After that, everything else is downhill.', 'Go.'],
    ['Make it bad on purpose: a terrible first draft.', 'You can fix bad. You can\'t fix nothing.', 'Start.'],
    ['Tell someone what you\'re about to do.', 'A message is enough: "Doing X for the next 30 min."', 'Now you have to.'],
    ['Change place: different room, café, balcony.', 'Take only what the task needs.', 'Start the moment you sit down.'],
    ['Set up everything you need, then stop thinking.', 'Open the file, close the other tabs.', 'Hands on the keyboard. Go.'],
  ],
};

// One-off changes that make the slip harder next time.
export const HARDER = {
  scroll: [
    'Move social apps off the Home Screen into a folder on the last page.',
    'Settings → Screen Time → App Limits: 30 minutes a day for Instagram and YouTube.',
    'Log out of Instagram on the phone. Logging back in is enough friction.',
    'Charge the phone outside your bedroom at night.',
  ],
  tv: [
    'Keep the remote in a drawer in another room.',
    'Unplug the TV after each use. Plugging it in makes it a choice.',
    'Turn off autoplay next episode on Netflix / YouTube.',
    'Decide TV time in the morning plan, e.g. 9–10 PM only.',
  ],
  urge: [
    'Settings → Screen Time → Content & Privacy → App Store & Web Content → Limit Adult Websites.',
    'Ask a friend to set the Screen Time passcode so you can\'t undo it.',
    'Don\'t take the phone to bed. Buy a cheap alarm clock.',
    'Notice when it happens most (late night? bored afternoons?) and plan something for that time.',
  ],
  think: [
    'Rule: decide once, in the evening review. During the day, just do.',
    'Keep one list. More lists = more deciding.',
    'Give every decision a 5-minute limit.',
  ],
  tired: [
    'Same sleep and wake time every day, even weekends.',
    'No screens 30 minutes before bed.',
    'Morning daylight within an hour of waking.',
  ],
  avoid: [
    'When you add a task, always write the first tiny step too.',
    'Schedule scary tasks before noon, when willpower is higher.',
    'Break big tasks into 30-minute pieces when you plan.',
  ],
};

export const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
