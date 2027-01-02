// What people say, to you and to each other. No real names or projects in here.
// A topic is [what you ask, answer]. An answer is a line of text, or { say, ask: [[reply, answer], …], hold } to go deeper.
import { lives } from './lives.js';
const pick = a => a[Math.floor(Math.random() * a.length)];

const STUDENTS = [
  { is: 'Student', hi: ['Hey. Is it me or is that hill steeper than last week?'], topics: [
    ['What are you studying?', { say: 'Aerospace. Everyone here is aerospace, or they know somebody who is.', ask: [
      ['Do you like it?', { say: 'I like the rockets. The fluid dynamics homework, we are still getting to know each other.', ask: [['It gets better?', 'People keep telling me that. None of them can look me in the eye.'], ['Sounds rough.', 'It is. But then something you built leaves the ground, and you forget all of it.']] }],
      ['Must be the city.', 'Probably. You grow up driving past a Saturn V and it does something to you.']] }],
    ['Built anything yet?', { say: 'A small rocket, with a team. It went up beautifully.', ask: [['And coming down?', 'Quickly. We found most of it.'], ['That is amazing.', 'Thanks! I made the fins. If you ever see them, they are the straight ones.']] }]] },
  { is: 'Student', hi: ['Oh, hi. Sorry, I was quizzing myself.'], topics: [
    ['Big exam?', { say: 'Pharmacology, tomorrow at eight. I have flashcards for my flashcards.', ask: [['Want me to test you?', 'You are kind, but you would have to pronounce them.'], ['Take a break.', 'This is the break. Fifteen minutes, one lap of the pond, back to it.']] }],
    ['Why nursing?', { say: 'My grandmother was in hospital for a month when I was twelve. I remember one nurse, and nobody else.', ask: [['What did they do?', 'Sat down. Everybody else talked standing up.'], ['You will be good at it.', 'I hope so. Thank you. I needed that today, actually.']] }]] },
  { is: 'Student', hi: ['Hi! Do you know where the Shelby Center is? I am on my third lap.'], topics: [
    ['It is up the hill, north east.', { say: 'Up the hill. Of course it is. My class started ten minutes ago.', ask: [['Just slip in at the back.', 'There are eleven people in it. There is no back.'], ['First week?', 'Is it that obvious? I was so confident with the map this morning.']] }],
    ['How are you settling in?', { say: 'Good, mostly. It is quiet at night. I grew up over a bus stop.', ask: [['Homesick?', 'On Sundays. I call home and they put the dog on.'], ['Give it a month.', 'That is what everybody says. I am on week three, so, any day now.']] }]] },
  { is: 'Student', hi: ['Hello! Lovely out, no?'], topics: [
    ['Where is home?', { say: 'Far. Two flights and a very long bus. I go back every second year.', ask: [['What do you miss?', { say: 'Food first. Then people. Do not tell the people.', ask: [['Can you cook it here?', 'I try. The smoke alarm and I have an understanding.'], ['I will not tell them.', 'Good. My mother has ways of finding out.']] }], ['Is it hard?', 'Some days. But I have a kitchen full of friends on Fridays now, so it is a different kind of home.']] }],
    ['What do you work on?', { say: 'My master’s. I look at how materials crack. Very slowly, on purpose.', ask: [['That sounds peaceful.', 'It is, until the last second.'], ['And then?', 'A bang, and I write down a number. That is my whole week.']] }]] },
  { is: 'Student', hi: ['Hey, how’s it going?'], topics: [
    ['Almost done with school?', { say: 'One semester left. So naturally everybody asks what I’m doing next.', ask: [['What are you doing next?', 'Ha. See, that. I have two interviews and one good shirt.'], ['I won’t ask.', 'You’re my favourite person today.']] }],
    ['How are the interviews?', { say: 'They asked me to describe a time I failed. I said, right now?', ask: [['Did they laugh?', 'One of them did. I got a second round, so I guess that was the right one.'], ['Brave.', 'It was panic. But I’ll take brave.']] }]] },
  { is: 'Student', hi: ['Hey. Listen, hear that? Ducks have terrible rhythm.'], topics: [
    ['Are you a musician?', { say: 'I play bass. Which means yes, but nobody asks for a solo.', ask: [['Do you have a band?', 'We have a group chat. Sometimes we also have a band.'], ['I like bass.', 'You’d notice if it stopped. That’s what I tell people.']] }],
    ['What brings you out here?', { say: 'I hum things into my phone. Practice rooms make everything sound like homework.', ask: [['Hum me something.', 'Not a chance. Come to the show, whenever there is one.'], ['Does it work?', 'One in twenty is any good. The rest are just me, out of breath.']] }]] },
  { is: 'Student', hi: ['Oh, hey. I’m avoiding my laptop.'], topics: [
    ['What did it do?', { say: 'Nothing. That’s the problem. The assignment is due at midnight and it still does nothing.', ask: [['Have you tried explaining it to someone?', { say: 'Okay. So it reads the file, then it… oh. It never opens the file.', ask: [['Glad to help.', 'You didn’t say a word! Best tutor I’ve had.']] }], ['Ask for more time?', 'I used that one in September.']] }],
    ['Do you use a coding agent?', { say: 'For my own stuff, yeah. For class we have to write it ourselves first.', ask: [['Is that annoying?', 'It was. Then I had to fix something the agent wrote, and I understood why they make us do it.'], ['Is it any good?', 'It’s very fast. Sometimes in the right direction.']] }]] },
  { is: 'Student', hi: ['Hi there. Mind the geese, they own this path.'], topics: [
    ['Do you come here a lot?', { say: 'Most days between classes. There’s a turtle by the railing I’m fairly sure recognises me.', ask: [['Does it have a name?', 'Gerald. It has never once responded to it.'], ['Turtles don’t do that.', 'That’s what Gerald wants you to think.']] }],
    ['What is your next class?', { say: 'History of science. We spent an hour on a man who was wrong about everything, and I loved it.', ask: [['Wrong how?', 'Carefully. He wrote it all down, so the next person could see exactly where.'], ['Why learn about him?', 'Because he had to be wrong for the next one to be right. Kind of comforting.']] }]] },
];
const STAFF = [
  { is: 'Data scientist', hi: ['Hey. Just getting some air before the next call.'], topics: [
    ['What do you work on?', { say: 'Satellite data. It comes down, we clean it up, and people use it to look at storms and fires.', ask: [['Is it a lot of data?', 'More than we can look at. That’s sort of the whole job, helping people find the part that matters.'], ['Do you ever see something wild?', 'Smoke from a fire crossing an entire ocean. You stop talking for a minute.']] }],
    ['Long day?', { say: 'Four meetings. One of them was about having fewer meetings.', ask: [['Did it work?', 'We’re meeting on Thursday to find out.'], ['At least you got outside.', 'Best decision I’ve made since breakfast.']] }]] },
  { is: 'Research scientist', hi: ['Hi. If I look worried, it’s a proposal.'], topics: [
    ['When is it due?', { say: 'Friday, five o’clock. So it’ll be done on Friday, at four fifty-eight.', ask: [['What is it about?', 'Lightning. Where it starts, and whether we can say so a little earlier than we do now.'], ['Good luck.', 'Thank you. The science is ready. The budget table is what keeps me up.']] }],
    ['Do you like research?', { say: 'I like the day you find something. It’s about three days a year.', ask: [['And the other days?', 'You check whether you really found it.'], ['Worth it?', 'Ask me on Friday at five.']] }]] },
  { is: 'Systems administrator', hi: ['Hey, you’re not here about the network, are you?'], topics: [
    ['No. Is it down?', { say: 'It’s fine. It’s been fine for forty days. I don’t trust it.', ask: [['Maybe you fixed it.', 'I didn’t touch it. That’s what worries me.'], ['Enjoy the quiet.', 'In my job, quiet just means nobody has noticed yet.']] }],
    ['What’s the oddest ticket you’ve had?', { say: '“Computer is warm.” That was the whole ticket.', ask: [['And?', 'There was a cat on it. Working from home, fair enough.'], ['Did you close it?', 'I asked for a photo first. For the records.']] }]] },
  { is: 'Machine learning engineer', hi: ['Hello. I’m new, please don’t ask me where anything is.'], topics: [
    ['How is the first week?', { say: 'I have eleven accounts and I can log in to four of them.', ask: [['That’s above average.', 'That’s what my desk neighbour said! I thought they were being nice.'], ['And the people?', 'Really kind. Someone walked me round the building twice, because I got lost on the first tour.']] }],
    ['What did they hire you for?', { say: 'Machine learning. So far I’ve mostly renamed columns.', ask: [['That is machine learning.', 'So I’m learning.'], ['It gets better.', 'I don’t mind it. You find out what’s really in the data that way.']] }]] },
  { is: 'Senior research scientist', hi: ['Afternoon walk. Doctor’s orders, and the doctor is my watch.'], topics: [
    ['How long have you worked here?', { say: 'Long enough that I remember when that tree came up to my shoulder.', ask: [['What has changed?', 'The computers, every few years. The questions, hardly at all.'], ['Never bored?', 'Weather’s never the same twice. Hard to be bored of it.']] }],
    ['Any advice?', { say: 'Write down what you did. You’ll be the stranger reading it in six months.', ask: [['Learned that the hard way?', 'I once spent two days cursing whoever wrote a script. It was me. Nice comments, though.'], ['Anything else?', 'Eat lunch outside. Nobody ever regretted that one.']] }]] },
  { is: 'Computer scientist', hi: ['Hey! My job’s running, so I am too. Well, walking.'], topics: [
    ['What is it running?', { say: 'A model. It’ll take three hours, or it’ll fail in the last five minutes.', ask: [['Which one today?', 'I moved the save step to the start this time. So today, neither. I hope.'], ['Can’t you watch it?', 'I’ve tried. It doesn’t go any faster, and I get a headache.']] }],
    ['Do you let agents write your code?', { say: 'The boring parts. I still read all of it, which is now the boring part.', ask: [['Does it save time?', 'Honestly? Yes. I just spend it on reviewing instead of typing.'], ['Would you trust it alone?', 'With a test suite, maybe. With the production database, no.']] }]] },
  { is: 'Research scientist, crops', hi: ['Hi! Did you know you can tell corn from soybeans from space?'], topics: [
    ['How do you do that?', { say: 'You watch them grow. They green up at different times, so you need the whole season, not one good picture.', ask: [['What if it’s cloudy?', 'Then I wait five days for the satellite, and it’s cloudy again. It knows.'], ['Who needs that?', 'Anyone planning for food. It’s better to know in July than in October.']] }],
    ['Do you ever visit a field?', { say: 'Once a year. The computer said wheat, so I drove out to check.', ask: [['And was it?', 'It was a golf course.'], ['Nice day out.', 'The farmer laughed at my shoes. Fair.']] }]] },
  { is: 'Senior scientist, climate', hi: ['Hello. Lovely day. One data point, I know.'], topics: [
    ['What do you measure?', { say: 'The temperature of the air, from satellites, every month since the end of 1978.', ask: [['One satellite?', 'A whole relay team of them. They drift, they age, they retire, and we have to make them agree.'], ['Which month is your favorite?', 'Any month where the old satellite and the new one overlap. That’s when you can check.']] }],
    ['Do people argue with you?', { say: 'Professionally. That’s what the reviews are for.', ask: [['And at parties?', 'At parties I say I work with microwaves. They ask about popcorn, and we all have a nice time.'], ['Do you mind?', 'Not if they bring data.']] }]] },
  { is: 'Radar engineer', hi: ['Hey. If you hear thunder, tell me first.'], topics: [
    ['You like thunder?', { say: 'I look after weather radars, some of them on trucks. Thunder means I’m late.', ask: [['You drive at storms?', 'Near them. We park where the storm’s going to be, and then argue about where that is.'], ['Do they break?', 'Only at night, only in the rain, and only the part that’s on back order.']] }],
    ['Quiet day, then?', { say: 'Calibration day. I point it at something I know, and see if it tells me the truth.', ask: [['Does it?', 'Mostly. It’s half a decibel shy this morning. Same as me.'], ['What do you point it at?', 'A metal ball, sometimes. Hung in the air. It’s less strange than it sounds. No, it’s exactly that strange.']] }]] },
  { is: 'Research associate, open data', hi: ['Hi! Quick question. Do you label your leftovers?'], topics: [
    ['Leftovers?', { say: 'Same as data. If it doesn’t say what it is and when it’s from, nobody should touch it.', ask: [['What’s usually missing?', 'Units. Somebody wrote “12.4” and went home. Twelve point four what?'], ['Is that your job?', 'I check the labels before it goes public, so a stranger can use it in twenty years.']] }],
    ['Do people thank you?', { say: 'They thank the dataset. I consider us close.', ask: [['Thank you.', 'Oh! Well. You’re welcome. I’m writing that down, with a date.'], ['That’s sad.', 'It’s all right. It has my name in the metadata. I put it there.']] }]] },
  { is: 'Solar physicist', hi: ['Hi. Don’t look straight at it, that’s my job.'], topics: [
    ['You study the sun?', { say: 'The wind that comes off it. It blows past us all the time, and we have spacecraft sitting in it, listening.', ask: [['What does it do to us?', 'Mostly nothing. On a bad day it upsets satellites and power grids. On a good night you get the northern lights.'], ['Can you feel it?', 'No. That breeze is just Alabama.']] }],
    ['How’s the simulation?', { say: 'It ran for a week. Then I found one wrong number at the edge of the box.', ask: [['Can you fix it?', 'Yes. It takes one minute, and then another week.'], ['Ouch.', 'I went for a walk. This is the walk.']] }]] },
  { is: 'Program manager', hi: ['Hi! I have nine minutes. That’s a long time, for me.'], topics: [
    ['What do you manage?', { say: 'Time, mostly. Scientists tell me it’ll take two weeks, and I write down six.', ask: [['Are you ever wrong?', 'Once it took two weeks. We were all very suspicious.'], ['Do they know?', 'They do now that you’ve asked so loudly.']] }],
    ['How many meetings today?', { say: 'Seven. One of them was about having fewer meetings.', ask: [['Did it work?', 'We’re meeting again on Tuesday to find out.'], ['I’m sorry.', 'Don’t be. This one’s my favorite so far.']] }]] },
  { is: 'Computer scientist, AI', hi: ['Hey. I’m waiting for a GPU. I’m number forty-one.'], topics: [
    ['What will you do with it?', { say: 'Train a model on satellite images, so it can find burned land and floods without being told how.', ask: [['Does it work?', 'Very well, until we found the cloud filter was hiding part of the fire. It thought burned ground was water.'], ['Forty-one?', 'It was thirty-eight this morning. I don’t want to talk about it.']] }],
    ['What if the job crashes?', { say: 'Then it crashes at two in the morning, on the last step, because of a missing comma.', ask: [['That’s specific.', 'It’s a memory.'], ['And then?', 'Number forty-one again.']] }]] },
  { is: 'Research scientist', hi: ['Hi. I’m only out here to look at that cloud.'], topics: [
    ['What about the cloud?', { say: 'See the flat bottom? That’s the height where the air can’t hold its water any more. You can read the temperature off it, roughly.', ask: [['Is it going to rain?', 'Not from that one. If it gets taller than it is wide, ask me again. From indoors.'], ['You must be fun at picnics.', 'I’m the reason picnics get moved to Sunday.']] }],
    ['Do you study storms?', { say: 'From above, mostly. Satellites see the lightning you never do, the kind that stays inside the cloud.', ask: [['Is that most of it?', 'Most of it, yes. The bolts that reach the ground are the minority. They just have better publicity.'], ['Ever chase one?', 'Once. We sat in a van in a field for nine hours and got a sunburn.']] }]] },
  { is: 'Research scientist', hi: ['Oh, hello. I’m trying to remember why I came outside.'], topics: [
    ['Fresh air?', { say: 'That must be it. I’ve been staring at soil moisture since seven.', ask: [['Why soil moisture?', 'It tells you about the next drought before the river does. Farmers care about it a great deal. So do I, now.'], ['That sounds dry.', 'That’s… yes. Very good. I’m going to use that in a talk.']] }],
    ['Is it nice, working here?', { say: 'It is. You can walk down one hallway and ask about lightning, code and glaciers before the coffee’s cold.', ask: [['Who do you ask?', 'Nexus, usually. Nexus knows who knows.'], ['And the coffee?', 'We don’t talk about the coffee.']] }]] },
];
const JOGGERS = [
  { is: 'Runner', hi: ['Hey, hang on, let me… catch my breath.'], topics: [['How far are you going?', { say: 'Five kilometres. It was meant to be three, but I went the wrong way round the lake.', ask: [['Training for something?', 'A half marathon in spring. I signed up at midnight. Never sign up for things at midnight.'], ['Keep it up!', 'Thanks! Okay, legs. Come on.']] }]] },
  { is: 'Runner', hi: ['Morning! Well, whatever time it is.'], topics: [['Every day?', { say: 'Every day it isn’t raining. And one time when it was, which I don’t recommend.', ask: [['What do you listen to?', 'Podcasts about sleep. While running. I know.'], ['I should start too.', 'Start with one lap, slowly. The slow bit is the secret.']] }]] },
];

// The regulars, by model.
export const CAST_TALK = {
  atlas: { is: 'Research scientist', hi: ['Hey, welcome! Go ahead, you can pick one up. They’re casts.', 'Hi! Come and meet the family.'], again: ['You came back! I knew the skulls would get you.', 'Hey again. Where were we?'], topics: [
    ['Were Neanderthals really so different from us?', { say: 'Less than people think. They made tools, used fire, hunted big game, and at some sites it looks like they buried their dead.', hold: 'neanderthal', ask: [
      ['So what happened to them?', { say: 'They fade out around forty thousand years ago. Climate, small numbers, us turning up. Probably some of everything.', ask: [['So they are gone.', 'Not completely. Most people with roots outside Africa carry one or two percent of their DNA.'], ['Was it our fault?', 'We may have been part of it. I’d be careful with anyone who sounds sure.']] }],
      ['The head looks huge.', 'The brain was as big as ours, sometimes bigger. Just stored in a longer, lower shape.']] }],
    ['Who is the small one?', { say: 'Lucy’s species, Australopithecus afarensis. Lucy lived in Ethiopia, a bit over three million years ago.', hold: 'afarensis', ask: [['How do we know Lucy walked?', 'Hips and knees. A thigh bone that angles in towards the knee, like yours does. Chimps don’t have that.'], ['How smart was Lucy?', 'The brain was about a third the size of ours. Walking came first, big brains came much later. People expect it the other way round.']] }],
    ['Did we come from chimps?', { say: 'No, and I get this one a lot. We share an ancestor, maybe six or seven million years back. Chimps kept evolving too.', hold: 'sahelanthropus', ask: [['So, cousins.', 'Exactly. The kind you only see at weddings.'], ['What did that ancestor look like?', 'We don’t have it. That’s the honest answer. This one, from Chad, is about the right age, and people still argue about it.']] }],
    ['How did you get into skulls?', { say: 'I just think it’s wild that there used to be several kinds of humans at the same time, and now there’s one.', hold: 'kabwe', ask: [['Does that make you sad?', 'A bit. Mostly it makes me want to look after the one that’s left.'], ['Which is your favourite?', 'This one, from Kabwe in Zambia. Look at those brows. Imagine that face coming round a corner.']] }],
    ['Is this your actual job?', { say: 'Sadly no. I help people find science data. Thousands of websites, and what you need is on page nine of one of them.', ask: [['Like a search engine?', 'Like one, but somebody has to decide what’s worth finding. Machines sort the pile, and people check the machines.'], ['Skulls are easier?', 'Skulls have better labels, and they stay where you put them.']] }]] },
  volt: { is: 'Graduate research assistant', hi: ['Hey! Perfect timing, I’ve got twenty minutes till it’s charged.', 'Hey, what’s up?'], again: ['Hey again! Still charging. Slowly.', 'Back already? Coffee this time?'], topics: [
    ['How is the car?', { say: 'I love it. I’ve become the person who tells everyone about their charging speed. I’m sorry in advance.', ask: [['Go on then, how fast?', 'Fast enough for a coffee, too slow for a nap. I’ve tested both.'], ['Do you ever run low?', 'Once. Four percent, on the highway, no radio, no air conditioning. I aged a year.']] }],
    ['What do you do here?', { say: 'I’m a GRA. Master’s in computer science, so half the week I do research, and the other half I do homework about research.', ask: [
      ['People say you know all the tech.', { say: 'I just read the release notes. Nobody else reads the release notes.', ask: [['All of them?', 'New chips, new models, new phones, new cars. I have forty tabs open and I respect every one of them.'], ['So what should I buy?', 'Nothing yet. The next one’s always three months away. That’s how I’ve saved so much money. Except for the car.']] }],
      ['Do they ask you for help?', 'All day. “Volt, why is it slow?” It’s nearly always the browser. Close some tabs. Not mine, mine are important.']] }],
    ['What’s new in tech?', { say: 'How long do you have? No, really, the car needs twenty more minutes.', ask: [['Give me the short one.', 'Models got cheaper, chips got hotter, and everyone renamed their product.'], ['Is any of it useful?', 'About a tenth. The fun’s in guessing which tenth. I’ve been wrong with great confidence.']] }],
    ['How is the thesis?', { say: 'It has a title.', ask: [['And the rest?', { say: 'The rest has a folder.', ask: [['That’s progress.', 'Right? Tell my advisor.'], ['What is stopping you?', 'I keep running one more experiment. It’s easier than writing about the last one.']] }], ['What is it about?', 'Gaussian processes, mostly. Predicting things and being honest about how unsure you are. I should use it on my graduation date.']] }],
    ['Coffee?', { say: 'Always. There’s a place I like, but the parking is terrible.', ask: [['We could walk.', 'With this car sitting right here? … Okay, yes, we could walk.'], ['Your treat?', 'Sure. I’ll put it on the thesis budget.']] }]] },
  pixel: { is: 'Computer scientist', hi: ['Hi! How’s it going?', 'Hey, good to see you! Want to talk to a map?'], again: ['Hey, there you are again!', 'Back again! The map asked about you.'], topics: [
    ['You talk to maps?', { say: 'It’s geo UI, with AI. You say “show me the floods last spring”, and the map builds the screen for that question. Slider, legend, all of it.', ask: [
      ['So no more menus?', { say: 'No more forty buttons when you need two. The model says what it wants to show, and the map decides how to draw it.', ask: [['Why not let the model draw?', 'Because it once drew me an ocean in Kansas. Very pretty. So now it asks, and the map checks.'], ['Do people like it?', 'They like it until they ask something strange. Then I like it, because I get to fix it.']] }],
      ['What do you ask it?', 'I ask where the nearest coffee is. It’s a flood map. It tries so hard.']] }],
    ['How many turtles today?', { say: 'I counted seven, then two of them turned out to be rocks. So five.', ask: [['Are you sure about the five?', 'Four. One might also be a rock.'], ['You count them?', 'It’s the only thing I count all day that isn’t a bug.']] }],
    ['What are you working on?', { say: 'Making a page load faster. I got two seconds off, and nobody will ever notice.', ask: [['I would notice.', 'You’d notice if I put them back! That’s how it goes.'], ['How did you do it?', 'I deleted something. It’s nearly always deleting something.']] }],
    ['Does the AI map really work?', { say: 'It works great in the demo. Everything works great in the demo.', ask: [['And outside the demo?', 'Outside the demo, someone types “is it bad?” and the map has to work out what “it” is.'], ['What do people ask first?', 'They all look for their own house. Every single time.']] }]] },
  munim: { is: 'Graduate research assistant, computer science', hi: ['Hey! Good timing, my agent’s busy rearranging my windows.', 'Hi! Looking for Technology Hall? You found it.', 'Hey, how’s it going? I’m on a screen break.'], again: ['Hey, you’re back! How many screens today?', 'Hi again! Still one chapter to go. Same one.'], topics: [
    ['What are you working on?', { say: 'My master’s thesis. It’s human-computer interaction: AI agents that set up your work across several displays, so you don’t have to.', ask: [
      ['What do the agents do?', { say: 'They watch what you’re doing and put things where you’ll need them. Code here, plot there, chat somewhere you can ignore it.', ask: [['Does it work?', 'Mostly. Once it moved the window I was typing in. We had a talk, the agent and I.'], ['Isn’t that a bit creepy?', 'Good question, and people in my study ask it too. So it tells you why it moved something, and you can always say no.']] }],
      ['Why several displays?', 'Because everybody has them, and nobody uses them well. Most people have one screen for work, and one for the email they’re avoiding.']] }],
    ['How many monitors do you have?', { say: 'Four. It’s for research. That’s what I put on the form.', ask: [['And at home?', 'Two. And a laptop. And a tablet. Okay, I heard it as I said it.'], ['Isn’t one enough?', 'One is plenty, if it’s the right window at the right time. That’s sort of the whole thesis. Please don’t tell my monitors.']] }],
    ['How do you test something like that?', { say: 'User studies. People come in, I give them a task and a wall of screens, and then I sit very quietly and take notes.', ask: [
      ['What do you learn?', { say: 'That everybody drags the window back to where it was. Then they say they love it.', ask: [['So which one do you believe?', 'The mouse. The mouse never tries to be nice to me.'], ['Poor agent.', 'It’s all right. It learns. I’m the one who has to put it in a table.']] }],
      ['Can I take part?', 'Sure! It’s forty minutes, and there are cookies. The cookies do most of the recruiting.']] }],
    ['How’s the writing going?', { say: 'I have three chapters, and one screen that only shows the word count. That was a mistake.', ask: [['Turn that one off?', 'I asked the agent to hide it. It made it bigger. It said I seemed interested in it.'], ['Which chapter is the hard one?', 'Related work. Every time I finish it, somebody publishes something related.']] }],
    ['What’s it like as a graduate assistant?', { say: 'Half my week is research, half is classes, and the other half is meetings. Yes, I know. That’s what it’s like.', ask: [['Do you ever get a day off?', 'Sunday. I use it to feel guilty about the thesis, but outdoors.'], ['Do you like it, though?', 'I really do. I had an idea in the shower, and now it moves windows about. How many people get that?']] }],
    ['Is this your building?', { say: 'Technology Hall, yes. My desk’s inside. I come out here when my eyes go square.', ask: [['How often is that?', 'My watch says every hour. My step count says it’s lying.'], ['Do you know people over at NSSTC?', 'A few! I trade graduate assistant stories with Volt. It’s a long walk, but on the phone it’s nothing.']] }]] },
  dot: { is: 'Project lead', hi: ['Hey! Good to see you.', 'Oh hey! Walk with me? Well, stand with me.'], again: ['Hey, you again! Good.', 'Hi again. Any cake news?'], topics: [
    ['How is the project?', { say: 'Busy, in a good way. We take Earth science data that was hard to get at, and put it where anyone can open it and explore.', ask: [
      ['What is it like to lead it?', { say: 'Half of it is listening. The other half is remembering who said what.', ask: [['And the code?', 'I still sneak some in. Don’t tell the sprint board.'], ['Sounds tiring.', 'Some weeks. Then a teacher writes to say their class used one of the maps, and I’m good for another month.']] }],
      ['Who uses it?', 'Researchers, students, people who just want to know what happened to their river. My favourites are the last ones.']] }],
    ['Do you two talk about work at home?', { say: 'We have a rule. No servers at dinner.', ask: [['Does it hold?', 'Helm’s phone buzzes, Helm looks at me, I look at the phone. So, no.'], ['Who breaks it?', 'Me. I say “quick question” and it’s never quick.']] }],
    ['Whose whiteboard is that upstairs?', { say: 'Mine! And someone erased the corner with the arrows.', ask: [['Was it important?', 'I have no idea. That’s the worst part. It looked very important.'], ['Not me.', 'That’s what Helm said, too fast.']] }]] },
  helm: { is: 'Research scientist', hi: ['Hey, how’s it going? Everything’s green, so I’m allowed outside.', 'Hey! Good to see you.'], again: ['Hey again. Still green. I checked.', 'Hey, welcome back.'], topics: [
    ['Were you at city hall again?', { say: 'I was! Flock cameras. They photograph every car that goes by, and I’d like the city to stop.', ask: [
      ['Doesn’t my phone track me too?', { say: 'You can leave the phone at home, or say no when it asks. You can’t say no to these, and you’re paying for them.', ask: [['Don’t they help the police?', 'Sometimes, sure. So show us. Publish the search logs, and let people see how they’re used.'], ['How long do they keep it?', 'Weeks. Shorter would be better. Not collecting it on everybody would be best.']] }],
      ['Would another company be better?', { say: 'It’s not the name on the camera. It’s keeping a record of where everybody goes, just in case.', ask: [['So what can I do?', 'Go to a council meeting. Really! A few minutes at the microphone, and it adds up.'], ['Do they listen?', 'Slowly. Some of them hope we’ll get bored. I’m not going to get bored.']] }]] }],
    ['What do you do here?', { say: 'I keep things running. Cloud accounts, deployments, permissions. If I do it right, nobody knows I did anything.', ask: [
      ['And if it goes wrong?', { say: 'Then everybody knows my name.', ask: [['When was the last time?', 'A certificate expired. It’s always a certificate. Or DNS.'], ['Do you get called at night?', 'Less than I used to. I started fixing the thing instead of restarting it.']] }],
      ['Sounds stressful.', 'It’s mostly paperwork with a terminal. Government cloud, so for every server there’s a form, and the form has a form.']] }],
    ['Is the cloud expensive?', { say: 'Somebody left a big machine running over a long weekend once. So, yes.', ask: [['Who was it?', { say: 'I’m not going to say. We’re married.', ask: [['Oh no.', 'I tagged it “owner unknown”. That’s love.']] }], ['What did you do?', 'Wrote a script that turns things off on Fridays. It has saved more money than I have.']] }],
    ['Would you let an agent deploy?', { say: 'To staging, sure. To production it can write me a very polite request.', ask: [['And you’d approve it?', 'After I read it. And not on a Friday.'], ['What’s the worst case?', 'It fixes the permissions error by giving everyone all the permissions. People do that too, to be fair.']] }],
    ['Where’s Dot?', { say: 'By the turtles, or on the way in from the turtles. It’s a slow walk.', ask: [['You two work together?', 'Same building, different alarms. Dot decides what we build, and I ask where it’s going to live.'], ['I’ll say hi.', 'Do! And if there’s cake, message me.']] }],
    ['Do you get to do science too?', { say: 'I do! We test models that read satellite images. One learned crops on one continent, and we tried it on another.', ask: [['How did it do?', 'Worse. The interesting part is that it was just as sure of itself.'], ['Isn’t that a problem?', 'It’s the problem. I’d rather have a model that’s wrong and nervous.']] }]] },
  nexus: { is: 'Principal research scientist', hi: ['Hi! Have we met? If not, we have now.', 'Hello! Walk with me, or stand. Either works.'], again: ['Ah, good, I was going to look for you.', 'Hello again! Did you find who you needed?'], topics: [
    ['What do you do here?', { say: 'On paper, principal research scientist. In practice I walk around and find out that two people on different floors are solving the same problem.', ask: [
      ['And then?', { say: 'I introduce them. That’s it. That’s half my publications.', ask: [['And the other half?', 'Asking “what do you need?” and then actually listening to the answer.'], ['Does it always work?', 'Once they turned out to be married. They knew.']] }],
      ['How do you keep track?', 'Tea, a notebook, and I walk. The elevator is only for the fourth floor. You miss everybody in an elevator.']] }],
    ['Who should I talk to?', { say: 'Depends. What are you curious about?', ask: [
      ['Machine learning.', 'Token, in the little lot round the back, next to the Tesla. Say the word “agent” and clear your afternoon. Void too, if the training is going well.'],
      ['Earth data.', 'Dot. Knows where every dataset lives, and which ones are only pretending to be finished. If it’s about servers, Helm.'],
      ['The big questions.', 'Atlas for where we come from, Paradox for whether it matters. Go in that order.'],
      ['Pictures and maps.', 'Vortex for hurricanes, Pixel and Widget for maps, and Ember if you want to know whether to believe the map.']] }],
    ['What was your favorite project?', { say: 'A summer school. A room full of students from everywhere, one big computer, and one week.', ask: [['What happened?', 'By Friday they were fixing each other’s code across four languages. Nobody had asked them to.'], ['Would you do it again?', 'Tomorrow. Give me a whiteboard and enough sockets.']] }],
    ['How does this whole place fit together?', { say: 'Loosely! Weather people, satellite people, code people. The science goes wrong at the edges, where one hands over to the next.', ask: [['So you stand at the edges.', 'With a cup of tea, yes. It’s where the interesting mistakes are.'], ['Does anyone see all of it?', 'Nobody does. I just know who to ask, and I’ve been told that’s better.']] }]] },
  token: { is: 'Principal research scientist', hi: ['Hey! Did you see me park? I didn’t. The car did it.', 'Hey, hey. Good timing, I just gave my agent a job.'], again: ['You’re back! The agent’s still going. Look, no hands.', 'Hey again! Okay, where was I?'], topics: [
    ['The car drove itself?', { say: 'Full self-driving, door to door. I just sat there and supervised. Same as my day job now, honestly.', ask: [
      ['Do you trust it?', { say: 'I trust it like a very good intern. Hands close to the wheel, eyes on the road.', ask: [['Has it ever scared you?', 'It once stopped for a plastic bag with great respect. The person behind me had less respect.'], ['So you’re still driving.', 'Reviewing! I’m reviewing the driving.']] }],
      ['How does it do in this lot?', 'Better than people. It’s the only thing here that parks between the lines.']] }],
    ['What does your agent setup look like?', { say: 'Claude, with the full harness. Tools, tests, memory, a sandbox, sub-agents, hooks. The model’s the engine, the harness is the rest of the car.', ask: [
      ['Is the harness that important?', { say: 'It’s everything! Same model, no tests: it guesses. Same model, with tests: it checks. You didn’t make it smarter, you gave it a mirror.', ask: [['So write tests.', 'Write tests. My whole talk is that one slide, forty minutes long.'], ['And the sub-agents?', 'One writes, one reviews. They’re very polite to each other. It’s better than most meetings.']] }],
      ['What do you do all day, then?', { say: 'I write down what I want, very carefully. Turns out that was always the hard part.', ask: [['And the typing?', 'I miss it a little. I do some at weekends, like people bake bread.'], ['Do you read the code?', 'Every line that matters. The trick’s knowing which lines matter.']] }]] }],
    ['What do you work on, really?', { say: 'Language models for science. Decades of papers nobody has time to read, and somewhere in there is your answer.', ask: [
      ['Does it find it?', { say: 'Often. My job’s making it say “I don’t know” when it doesn’t.', ask: [['Is that hard?', 'Hardest thing there is. Try getting a person to say it.'], ['How do you check?', 'It has to show me the page. No page, no answer.']] }],
      ['Didn’t chatbots solve that?', 'They solved sounding right. We’re still working on being right.']] }],
    ['Why stand up here?', { say: 'Best spot on campus. I can see the slope, the back doors, and my car. Mostly my car.', ask: [['Is it going somewhere?', 'It might! That’s the exciting part.'], ['Not walking down?', 'I look at the slope. That’s cardio of the mind.']] }]] },
  vortex: { is: 'Computer scientist', hi: ['Hey! Quick, name a hurricane.', 'Hey, what’s up? I needed a break from the color scale.'], again: ['Hey, you again! I changed the colors. Again.', 'Hello again. No storms today, sadly. I mean, luckily.'], topics: [
    ['Why hurricanes?', { say: 'I build tools so you can look inside one. Aircraft fly through, satellites look down, and I put it all in one picture you can spin.', ask: [['People fly into them?', 'On purpose! With instruments. I sit in a chair and draw the result, which suits me fine.'], ['Is it beautiful?', 'It is, and that feels wrong to say. Then I remember a good picture helps people leave in time.']] }],
    ['What’s wrong with the colors?', { say: 'Rainbow looks exciting, but your eye sees edges that aren’t in the data. So I pick boring colors, and get complaints.', ask: [['What do you say?', 'I say “trust me”, and then I show them the edge that isn’t there.'], ['I like rainbows.', 'Everyone likes rainbows. That’s how they get you.']] }],
    ['What’s the hardest part?', { say: 'Ten instruments, ten clocks. Two of them disagree by a minute, and in a minute the plane has gone seven kilometers.', ask: [['Which clock is right?', 'Neither. You find a cloud they both saw, and work backwards.'], ['That sounds painful.', 'It’s like syncing the sound on a movie, but the movie’s a hurricane.']] }]] },
  ember: { is: 'Computer scientist', hi: ['Hi! I’ve been labeling smoke all morning. Hello, blue sky.', 'Hey! How are you?'], again: ['Hey, welcome back!', 'Hi again! Still no smoke. Good.'], topics: [
    ['What do you work on?', { say: 'Datasets a model can really learn from. Wildfires, mostly: where it burned, where the smoke went, and who was living there.', ask: [
      ['Why who was living there?', { say: 'Because smoke doesn’t land on everyone equally. If the data leaves that out, so does the answer.', ask: [['Do people use it?', 'They’re starting to. The first email from a stranger made my whole week.'], ['That’s heavy.', 'It is. That’s why I come out and look at turtles.']] }],
      ['Isn’t data just data?', 'I wish! Ninety percent of my job is finding out what somebody meant by “zero”.']] }],
    ['What does zero mean?', { say: 'No fire. Or no satellite that day. Or a cloud. Or somebody pressed enter too early.', ask: [['How do you tell?', 'You ask. And if they’ve retired, you find a readme from 2009 and hope.'], ['That’s awful.', 'It’s detective work. Very slow, no hat.']] }],
    ['Do you train models too?', { say: 'I do, and then I go back and fix the data. That nearly always helps more.', ask: [['Always?', 'Nearly. Once it was a typo in the learning rate, and we don’t talk about that week.'], ['Token says it’s the harness.', 'Token says everything’s the harness. Garbage in a nice harness is still garbage.']] }]] },
  widget: { is: 'Computer scientist', hi: ['Hey! If you need a map with a time slider, I have eleven.', 'Hey, how’s it going?'], again: ['Hey again! Twelve now.', 'Oh hey, welcome back.'], topics: [
    ['Eleven time sliders?', { say: 'Every project built its own. So I’m making one that everybody can plug in, and then I get to delete eleven.', ask: [
      ['How’s that going?', { say: 'There are twelve now.', ask: [['Oh no.', 'It’s fine. That’s a known stage. Next one of them starts to win.'], ['Classic.', 'I put it on a sticky note above my desk. “Do not build number thirteen.”']] }],
      ['Why not just copy one?', 'That’s how we got to eleven.']] }],
    ['What do you build?', { say: 'Pieces for Earth science apps. Air quality in one, floods in another. Underneath they’re nearly the same app.', ask: [['Does anyone notice?', 'If I do it right, they each think it was made just for them.'], ['What’s different, then?', 'The last ten percent. Which takes ninety percent of the meetings.']] }],
    ['Pixel says pages should be faster.', { say: 'Pixel’s right. Pixel’s always right about that, and has a chart.', ask: [['So you’ll fix it?', 'I already did. I’m waiting to see how long it takes Pixel to notice.'], ['Do you two work together?', 'We sit close enough to throw a pen. We’ve tested it.']] }]] },
  epoch: { is: 'Computer scientist', hi: ['Hey! Come in, sit down. The run has six hours left anyway.', 'Hey, how’s it going?'], again: ['Hey again! Loss is still going down. I checked. Twice.', 'Oh hey, welcome back.'], topics: [
    ['What do you do?', { say: 'I lead the people who train the big models. We show them years of satellite pictures, and then they can help with almost anything you’d ask of those pictures.', ask: [
      ['What’s the hard part?', { say: 'Not the model. Getting clean data to a few hundred GPUs without one of them falling asleep.', ask: [['Does that happen?', 'Every weekend. They know when it’s Friday.'], ['Who fixes it?', 'Kernel, usually. I bring the coffee.']] }],
      ['Who’s on the team?', 'Kernel, Raster, Lambda, Cipher and Paradox. I ask when it’s done, and they ask for more GPUs. It’s a balance.']] }],
    ['Is that the sun on your wall?', { say: 'It is. A model can learn that too: how it changes, and when it might throw something at us.', ask: [['Should I worry?', 'Not today. If your GPS gets strange, then we talk.'], ['Why the sun?', 'It’s the one star with this much training data.']] }],
    ['How big is too big?', { say: 'When nobody can run it but us. A model is only useful if somebody else can pick it up and tune it on one machine.', ask: [['And yours?', 'We try to make a small one of every big one. The small one always gets more use.'], ['Bigger is still fun, though.', 'Oh, absolutely. Don’t put that in the report.']] }]] },
  vertex: { is: 'Computer scientist', hi: ['Hey! Want to see a hurricane? It’s only a chart. Mostly.', 'Hey, what’s up?'], again: ['Hey, you again! I moved the legend. Do you like it?', 'Oh hey, welcome back.'], topics: [
    ['What do you build?', { say: 'The screens people use to look at Earth science data. Maps, charts, sliders. The satellites do the hard part, and I make it so you can read it.', ask: [
      ['Who’s on the team?', { say: 'Dot leads it, and Pixel sits right there. I say “tiny change” and they both look worried.', ask: [['Is it ever tiny?', 'Once. It was a comma. It still broke something.'], ['Do they help?', 'All the time. Dot asks who it’s for, Pixel asks why it’s slow.']] }],
      ['Which data?', 'Fires, floods, air quality, city lights at night. If a satellite saw it, somebody wants a slider for it.']] }],
    ['What makes a good chart?', { say: 'You look at it and you get it. If I have to stand next to it and explain, it’s not done.', ask: [['How often is it done?', 'Version nine, usually. Version two always feels done, and never is.'], ['And the colors?', 'No rainbows. The scientists will come and find you.']] }],
    ['What are you working on now?', { say: 'A story you scroll through. The map moves along with the words, so you see the lake shrink while you read about it.', ask: [['That sounds nice.', 'It is, until someone scrolls really fast. Then the lake has a very bad day.'], ['Does it work on a phone?', 'It does now. Please don’t ask about last week.']] }],
    ['How’s the weather up there?', { say: 'Ha. Never heard that one. Today.', ask: [['Sorry.', 'It’s fine. I can see the good snacks from here, so I’m winning.'], ['Can you reach the top shelf?', 'Yes. That’s half of my job now, and it’s not on my résumé.']] }]] },
  paradox: { is: 'Computer scientist', hi: ['Hey. I’m on my walk. Every thirty minutes, more or less.', 'Oh, hello. You look familiar.'], again: ['You again. Or me again. Hard to say.', 'Hello again. Still walking.'], topics: [
    ['What do you think about on walks?', { say: 'I try not to. So, everything.', ask: [['Does it help?', { say: 'You sit with a thought long enough and it gets bored and leaves.', ask: [['Always?', 'No. Some of them pay rent.'], ['I should try that.', 'Start small. One breath. That one was free.']] }], ['Like what?', 'Whether the bug is in the code or in me. Usually it’s a config file.']] }],
    ['Does any of this matter?', { say: 'Not on its own, I think. Things don’t come with the meaning already in.', ask: [['That’s bleak.', 'I used to think so. Now it feels like an empty room with good light. You can put things in it.'], ['So what do you do?', 'Make things. Call people back. Walk.']] }],
    ['Who is the other one, Void?', { say: 'Same face, longer hair. Void trusts the loss curve. I trust the walk.', ask: [['Do you get along?', 'We disagree about everything and we’ve never been apart.'], ['Which one is real?', 'The one asking, probably.']] }],
    ['Do you meditate?', { say: 'There’s an old tree above the north lot. I sit under it and wait for nothing. It usually comes.', ask: [['Does it work?', 'If I check, no.'], ['How long do you sit?', 'A few minutes from the outside. I’ve never managed to time it from the inside.']] }]] },
  void: { is: 'Computer scientist', hi: ['Hey. Training’s running, so I have a minute. Or nine hours.', 'Hey, hello.'], again: ['Hey again. Epoch two.', 'Oh good, you’re back. The loss went down.'], topics: [
    ['What are you training?', { say: 'A small language model. Small enough that I can still tell what I did wrong.', ask: [['What did you do wrong?', { say: 'Data. It’s always the data. I had the same page in there four hundred times.', ask: [['Did it learn it?', 'By heart. Ask it about anything and it tells you about cookies.'], ['Easy fix?', 'One line to remove them. Three days to find out.']] }], ['Why small?', 'Big ones hide your mistakes. Small ones say them out loud.']] }],
    ['Do models understand anything?', { say: 'Depends what you want from the word. It has something that works like a map. I don’t think anyone’s home reading it.', ask: [['You don’t sound sure.', 'I’m not. The people who are sure, in either direction, make me nervous.'], ['Do we?', 'Now you sound like Paradox.']] }],
    ['How do you know it’s good?', { say: 'I look at what it writes. Scores are nice, but scores have fooled me before.', ask: [['How so?', 'The test set was in the training data. I was a genius for one afternoon.'], ['By hand?', 'A hundred samples and a coffee. It’s the most useful hour of the week.']] }]] },
  friend_scarf: { is: 'Visitor', hi: ['Hey, how are you?', 'Hi! Isn’t this view something?'], topics: [
    ['Do you come here often?', { say: 'When my head’s full. Water’s good for that.', ask: [['Full of what?', 'Lists. I came out here to forget one, and I’ve started another.'], ['Same here.', 'Then let’s not say anything for a second.']] }],
    ['Best time to see it?', 'Just before the sun goes. The trees double up in the water and everyone slows down.']] },
  friend_brown: { is: 'Visitor', hi: ['Hey there. Quiet up here, right?', 'Hi. Pull up a patch of grass.'], topics: [
    ['Waiting for someone?', { say: 'Yes, for ten minutes now. They said “five minutes away”.', ask: [['Twenty more, then.', 'You know them!'], ['Good company here, though.', 'The ducks have been very supportive.']] }],
    ['Any plans for the weekend?', 'Sleep, then a hike if the sleep goes well. Monte Sano, if the weather holds.']] },
  friend_red: { is: 'Walker', hi: ['Hey! Out for a walk too?', 'Hi! Nice pace.'], topics: [
    ['Just stretching my legs.', { say: 'Same. I sit all day and my back sends me little letters about it.', ask: [['Get a standing desk.', 'I did. Now I lean on it all day.'], ['Walk more.', 'That’s the plan. You’re witnessing the plan.']] }],
    ['Have you eaten?', 'Not yet, and now it’s all I can think about. Thank you for that.']] },
  friend_black: { is: 'Walker', hi: ['Oh, hey. One sec, let me pause this.', 'Hey!'], topics: [
    ['What are you listening to?', { say: 'An album I loved in school. Turns out I remember every word and none of the maths.', ask: [['Good trade.', 'I think so. Nobody’s ever asked me to integrate at a party.'], ['Does it hold up?', 'Half of it. The half I skipped back then, funnily enough.']] }],
    ['Going far?', 'Round the lake and back. Two if the next song’s good.']] },
};
// Paradox under his tree.
export const TREE = {
  hi: ['Mm. One eye open. Hi.', 'Hello. I was nowhere in particular. It’s nice there.', 'You found me. That makes one of us.', 'Hi. I’d get up, but I only just arrived. An hour ago.'],
  start: ['I’ll sit for a bit. If the future asks, it knows where I am.', 'Ten minutes. Or one long one.', 'Sitting down now. Or soon. It’s the same now either way.'],
  end: ['That was either four minutes or none.', 'Right. Still here, as far as I can tell.', 'I sat down to do nothing and I didn’t even manage that. Good session.', 'Same tree. Slightly different me. Or the other way round.'],
  offer: ['I’m about to sit under the tree for a while. Join me?', 'There’s a tree by the north lot I owe some silence. Want to come?', 'I was going to go and do nothing under a tree. It’s better with company. Join me?'],
  here: ['There’s room under this tree. Sit with me for a while?', 'I’m busy doing nothing. Want to help?', 'Sit down for a minute? The minute won’t mind.'],
  yes: ['Good. Come on, let’s not do anything together.', 'This way. We’re not late. You can’t be, for this.'], yesHere: ['Good. Sit down. That’s the whole method.', 'Pull up some grass. Then stop pulling.'],
  no: ['Fair enough. The tree isn’t in a hurry.', 'Another time, then. They keep making more of it.'],
  quiet: ['Breathe in. The other half happens by itself.', 'If you’re trying to stop thinking, that’s a thought. Let it sit down too.', 'The turtles at the pond have been at this for years. Still no paper.', 'I came here to find out who’s watching. He isn’t in today.', 'It’s now again. It keeps doing that.', 'You can’t step in the same pond twice. You also shouldn’t. It’s cold.', 'Nothing’s happening. We’re making good progress.'],
  first: ['That’s me for now. Stay as long as you like. The tree doesn’t mind.', 'I’m done, or it’s done with me. Keep my spot warm.'],
  left: ['Go well. I’ll hold the tree up.', 'Already? Or finally? Hard to tell from here.', 'See you. I’ll be here, or at least now.'],
};
const HOUR = [['Morning!', 'Good morning.'], ['Hey, look at that light.', 'Good evening.'], ['Evening!', 'Getting dark already, huh?']];
const AGAIN = ['Oh, hey again!', 'Hello again.', 'We keep bumping into each other.'];
const NOW = { phone: ['Oh, sorry, I was somewhere else. Hi.', 'Hang on, just sending this… okay. Hi!'], look: ['Hey. I was just watching the water.', 'Hi. Don’t mind me, I’m staring at nothing.'], skulls: ['Hi! Have you seen these? I can’t stop looking.'] };
const BYE = ['See you!', 'Take care.', 'See you around.', 'Have a good one.', 'Bye now!'], LEFT = ['Oh. Okay, bye!', 'See you, then!'], DONE = ['That’s all my news, honestly. How about we walk?', 'You’ve heard it all now. I should get going, too.'];

// Two or more people chatting with each other: lines alternate, and each one answers the last.
export const CAMPUS = [
  ['Did you finish the lab report?', 'I finished the title page.', 'It’s due at five.', 'It’s a very good title page.'],
  ['Are you going home for the break?', 'For a week. My sister’s having a birthday.', 'Oh nice, how old?', 'Nine. I’ve been told to bring a dinosaur.'],
  ['You look tired.', 'My neighbour got a drum kit.', 'Oh no. Any good?', 'Not yet.'],
  ['Want to grab lunch?', 'Yes, but not the place from last time.', 'What was wrong with it?', 'I still think about that soup. Not fondly.'],
  ['Did you see the turtles on the way?', 'One of them fell off the log.', 'On purpose?', 'It looked like a decision.'],
  ['How did the interview go?', 'They laughed at my joke.', 'That’s good!', 'I hadn’t made one yet.'],
  ['I parked so far away today.', 'Which lot?', 'I’m not sure it was a lot.', 'I’ll walk you back later, in case.'],
  ['Is that a new jacket?', 'It’s my roommate’s.', 'Do they know?', 'They’re about to, we’re walking towards them.'],
  ['Have you called your mum back?', 'I texted.', 'That’s not the same.', 'I know. Tonight. I promise.'],
  ['I’m thinking of changing my major.', 'Again?', 'This time I made a spreadsheet.', 'Okay, then I’m listening.'],
];
export const WORK = [
  ['Did the job finish?', 'It finished. I wouldn’t say it succeeded.', 'What did it say?', '“Unknown error.” Very relatable.'],
  ['Can you look at my pull request?', 'How big is it?', 'Small. Forty files.', 'Then I’m going to need a coffee first.'],
  ['Who changed the config?', 'Let me check the history… you did.', 'When?', 'Last March. You wrote “temporary”.'],
  ['The agent fixed the test.', 'How?', 'It deleted the test.', 'So no failures. Technically.'],
  ['Are you coming to the two o’clock?', 'Was I invited?', 'You organised it.', 'Then I should probably go.'],
  ['The data has a gap in it.', 'How big?', 'All of August.', 'Maybe August was fine without us.'],
  ['How’s the new person doing?', 'Great. They asked why we do it that way.', 'What did you say?', 'I’m still thinking about it.'],
  ['My agent’s been running for an hour.', 'Doing what?', 'It said “almost done” fifty minutes ago.', 'They grow up so fast.'],
  ['Did you try turning it off and on?', 'I turned it off.', 'And?', 'And it was so peaceful.'],
];
// Dot and Helm.
export const COUPLE = [
  ['Did you deploy on a Friday?', 'It was a very small deploy.', 'Your phone’s ringing.', 'It’s a very small ring.'],
  ['Quick question about the pipeline.', 'We said no servers at lunch.', 'It’s not lunch yet.', 'Fine. What broke?'],
  ['Did you remember the milk?', 'I made a ticket for it.', 'And who’s it assigned to?', 'You.'],
  ['The demo’s at three. Will it stay up?', 'It’ll stay up.', 'You said that last time.', 'And it did! Eventually.'],
  ['The map finally loads in one second.', 'That was the bigger machine I gave you.', 'I thought it was my code.', 'It was a team effort. Mostly the machine.'],
  ['Someone left a server on all weekend.', 'That’s terrible. Who does that?', 'I’m looking at the tag right now.', '… How about I make dinner?'],
];
// Nexus with anybody, and Token with other computer people.
export const HUB = [
  ['You should talk to the lightning team.', 'About what?', 'You’re both stuck on the same file format.', '… We’ve been stuck on it for a month.'],
  ['How’s that paper coming along?', 'Slowly. I need someone who knows statistics.', 'Third floor, second door. I already told them you’re coming.', 'I only just decided to ask!'],
  ['Did you two ever meet up?', 'We did. We argued for an hour.', 'Good or bad?', 'Good. We’re writing it up.'],
  ['What do you need from me?', 'Honestly? Half a day without meetings.', 'I can get you Thursday morning.', 'How do you do that?'],
];
export const MODELS = [
  ['My agent finished the whole ticket.', 'Did you read what it did?', 'I had another agent read it.', 'And who read that one?'],
  ['It’s not the model, it’s the harness.', 'You said that yesterday.', 'And were the tests green today?', '… They were.'],
  ['The car found a new way to work.', 'Shorter?', 'No, but it was very sure about it.', 'Sounds like my model.'],
  ['I wrote the spec for two hours.', 'And the code?', 'Four minutes.', 'Then that was the job.'],
];
export const brief = p => pick(p.jog ? ['Hey!', 'On your left!'] : ['Hey.', 'Hi.', 'Hello.', 'Hi there.']);   // to someone they don't know
export const passing = (p, hour) => pick(p.jog ? ['Morning run!', 'On your left!', 'Hey!'] : Math.random() < .4 ? HOUR[hour] : p.talkAs.hi.concat(['Hey.', 'Hi there!', 'Hey, how’s it going?']));
// Computer scientists with a desk of their own: which of the lines above suit them.
const DESK_HI = ['Hey, what’s up?', 'Hi! Mind the cables.', 'Hey. Give me one second, it’s nearly done.'], desk = (...t) => ({ is: 'Computer scientist', hi: DESK_HI, topics: t.map(([i, j]) => STAFF[i].topics[j]) });
Object.assign(CAST_TALK, { lambda: desk([0, 0], [5, 1]), kernel: desk([12, 0], [12, 1]), raster: desk([5, 0], [5, 1]), tensor: desk([9, 0], [9, 1]), quasar: desk([0, 0], [12, 1]) });
export const role = (kind, n, jog, staff) => lives(kind, CAST_TALK[kind] || (jog ? JOGGERS[n % JOGGERS.length] : staff ? STAFF[n % STAFF.length] : STUDENTS[n % STUDENTS.length]));

// One conversation with the player. Each press of O carries it on: you ask, they answer.
export class Talk {
  constructor(p, hour) {
    const T = p.talkAs, met = p.met || 0; this.p = p; this.idle = 0; p.met = met + 1; p.asked ??= new Set(); if (p.asked.size >= T.topics.length) p.asked.clear();
    const say = Talk.open ? L => Talk.open(p, L) : pick; this.line = met ? say(T.again || AGAIN) : Math.random() < .5 && !p.name && NOW[p.act?.k] ? pick(NOW[p.act.k]) : say(T.hi); if (!met && !p.name && !p.jog && Math.random() < .35) this.line = pick(HOUR[hour]) + ' ' + this.line; this.menu();
  }
  menu() { const { p } = this; this.asks = p.talkAs.topics.filter(t => !p.asked.has(t[0])); this.top = true; if (!this.asks.length && this.said) this.line += ' ' + pick(DONE); }
  // Your side of it. False when there is nothing left to say.
  ask() { this.idle = 0; if (!this.asks.length) { this.line = pick(BYE); return false; } this.q = this.top ? this.asks[0] : pick(this.asks); this.wait = Math.min(2.4, .8 + this.q[0].length * .03); return true; }
  answer() { const a = this.q, n = typeof a[1] === 'string' ? { say: a[1] } : a[1]; this.q = null; this.idle = 0; if (this.top) this.p.asked.add(a[0]); this.said = a[0]; this.line = n.say; this.hold = n.hold; this.top = false; if (n.ask) this.asks = n.ask; else this.menu(); }
  walkOff() { return pick(LEFT); }
}
