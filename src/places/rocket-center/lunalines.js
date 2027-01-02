// What Luna says, and the stops of her tour. The facts are those of the plaques in src/places/rocket-center/rockethall.js and visitorkinds.js. She makes no claims about herself.
// node: where the one who is led comes to stand (the ways of visitornets.js, hall); look: what it is about [x, z, metres over the floor]
export const TOUR = [
  { node: 'engines', name: 'the F-1 engines', look: [-1141.3, 1370.4, 5], say: ['These are the five F-1 engines. Each one is almost 19 feet long and pushed with about 1.5 million pounds.', 'Together they burned some 13 metric tons of kerosene and liquid oxygen every second.', 'And all of that for only about two and a half minutes!'] },
  { node: 'stage1', name: 'the first stage', look: [-1155.2, 1377.6, 7], say: ['This is the first stage: 138 feet long and 33 feet across.', 'This very rocket never flew. In 1966 and 1967 it was shaken in a test stand here in Huntsville, to learn how a Saturn V bends in flight.', 'Today it is a National Historic Landmark.'] },
  { node: 'j2', name: 'the second stage', look: [-1180.0, 1390.6, 7], say: ['The second stage has five J-2 engines. They ran on liquid hydrogen and liquid oxygen for about six minutes.', 'Its two tanks share one insulated wall. That saved tons of weight.'] },
  { node: 'ring', name: 'the instrument unit', look: [-1197.8, 1390.5, 1.8], say: ['This ring was the brain of the rocket. Its computer and gyroscopes steered all three stages.', 'The computer had three equal parts that voted, so that one of them could fail.'] },
  { node: 'stage3', name: 'the third stage', look: [-1205.3, 1403.8, 7], say: ['The third stage has a single J-2 engine, and it could be started twice.', 'The first time to reach orbit, the second time to leave it for the Moon.', 'The Skylab space station was made from a stage like this one.'] },
  { node: 'trailer', name: 'the quarantine trailer', look: [-1215.9, 1418.9, 1.8], say: ['After the first landings nobody could be sure that the Moon held no germs.', 'So the crews came home in a sealed trailer like this. This one carried the crew of Apollo 12 in November 1969.'] },
  { node: 'arm', name: 'the swing arm', look: [-1237, 1407.5, 4.5], say: ['The crews walked over a bridge like this to get into the rocket, high above the ground.', 'The small white room at the end kept the dust out. For the launch the whole arm swung away.'] },
  { node: 'capsule', name: 'the escape tower', look: [-1240.2, 1422.0, 7], say: ['Up there is the tip of the rocket, with a small rocket of its own in front.', 'Had a launch gone wrong, it would have pulled the crew away in seconds.', 'The capsule up there, right behind that small rocket, is a test article. It flew twice, in 1964 and 1965, to try that out.'] },
  { node: 'lander', name: 'the lunar module', look: [-1256.9, 1421.6, 3], say: ['The lunar module only had to fly where there is no air, so it needed no smooth shape.', 'Its lower half stayed on the Moon.', 'The rover next to it was developed under the Marshall Space Flight Center here in Huntsville. It was driven on Apollo 15, 16 and 17.'] },
  { node: 'casper', name: 'the Apollo 16 capsule', look: [-1248, 1433.5, 1.6], say: ['And this one is real. It is Casper, the capsule that took three astronauts to the Moon and back in April 1972.', 'Its skin was scorched on the way home, at some 25,000 miles an hour.'] },
];
export const SAY = {
  hello: ['Hi, I am Luna J. Welcome to the Saturn V hall!'], again: ['Hello again!'], free: ['Enjoy the hall! I am right here if you need me.'],
  start: ['Great! Just follow me. If you want to stop, simply walk off, and I will wait.'], wait: ['No hurry. I will wait here for you.'], stay: ['Take your time. Talk to me when you want to go on.'], on: ['Here we go!'],
  bye: ['That was the tour. Thank you for coming along!', 'Stay as long as you like. I am going back to the door.'], end: ['All right! Enjoy the rest of the hall. I am going back to the door.'], left: ['I am going back to the door. Come and find me there!'],
};
export const ASK = [
  ['Is this a real Saturn V?', ['Yes, it is a real one, called SA-500D. It was built for tests and never flew.', 'The one standing outside is a full-size model.']],
  ['How big is it?', ['363 feet, when it stands. That is why it lies down in here!']],
  ['What here has been to the Moon?', ['Casper has, the capsule of Apollo 16. It is at the far end of the hall.']],
  ['How do I get out?', ['Through the opening right by the door where I stand, into the lobby. The stairs there lead down to the courtyard.']],
];
