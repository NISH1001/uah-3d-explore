// Every number by which regions come and go (src/core/regions.js). Two values: computer, phone; three: also a strong computer. Metres, seconds, MB, milliseconds.
export const RULES = {
  budget: [800, 300, 1200],       // pictures and shapes together, everything counted
  fixed: [825, 300, 825],         // of that the campus, which is always there (measured in v0.13.2, less the west); goes down with every part of it that becomes a region
  least: [350, 150, 600],         // so much the regions may always have, however much is fixed: else the campus alone, over the budget as it is, would push out every region at once
  outside: { load: [250, 250], unload: [400, 400] },      // pieces of the map
  simple: { load: [200, 200], unload: [350, 350] },        // what shows a simple shape of itself from afar (a rocket, plain blocks): the real thing can come later than other pieces of the map
  inside: { load: [110, 70], unload: [260, 220] },        // the insides of buildings: only seen from close by, so whoever drives past on the road does not fetch them. At least 150 m between the two
  asleep: { wake: [200, 160], sleep: [300, 240], seen: [50, 110] },        // hidden shapes and pictures, wherever they are (src/render/asleep.js): metres from each of them
  ground: { ahead: 60 },      // the pictures of the ground (src/render/farground.js): so many metres before one could tell they are finer again
  squeeze: { least: 60000, after: 3, wide: 256, rows: [32, 32], bad: 10, share: .02 },      // pictures in the chip's own formats (src/render/squeeze.js): from so many dots on, seconds after they came, blocks across and rows turned at once; it stays as it is if more than this share of its blocks is off by more than `bad` of 255
  away: 60,        // so long nobody has needed it before it goes
  spare: 12,       // over the budget: so long at least, or a step to and fro at a border would fetch it anew each time
  every: .25,      // so often it is asked who needs what
  slice: 4,        // building work in one picture
  hurried: 24,     // the same while somebody waits to arrive
  patience: 15,    // so long a jump waits for the region it leads to
  again: 20,       // until another try when something could not be fetched
};
