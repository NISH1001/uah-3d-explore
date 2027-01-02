// The course of Luna's tour, without any picture: what she does next, and when. src/places/rocket-center/luna.js carries it out, tools/luna_test.mjs plays it through.
//   home: at the door   lead: on the way to a stop, the player behind her   tell: at the stop   paused: the player went their own way, she waits   back: on her way to the door
const IDLE = 120, GONE = 45, FAR = 26, REST = 2.6;
export const pages = (list, left = 0) => list.map(t => ({ t, s: 1.5 + t.length * .052 })).concat(left ? [{ t: '', s: left }] : []);
export class Tour {
  // does: { say(text, seconds), go(i): walk to stop i, lead(i): take the player along, loose(): let go of the player, home(): walk to the door, turn(i) }
  constructor(stops, lines, does) { Object.assign(this, { stops, lines, does }); this.reset(); }
  reset() { this.state = 'home'; this.i = 0; this.say_ = []; this.t = 0; this.idle = 0; this.away = 0; this.off = false; this.told = false; }
  get on() { return this.state === 'lead' || this.state === 'tell' || this.state === 'paused'; }
  speak(list, left) { this.say_ = pages(list, left); this.t = 0; this.page(); }
  page() { const p = this.say_[0]; if (!p) return; this.t = p.s; if (p.t) this.does.say(p.t, p.s); }
  start() { this.i = 0; this.told = false; this.speak(this.lines.start); this.go(); }
  go() { this.state = 'lead'; this.off = false; this.idle = this.away = 0; this.does.go(this.i); this.does.lead(this.i); }
  // on with it: to the stop they were on the way to, or to the next if this one has been told
  next() { if (!this.on) return; if (this.told) { if (this.i + 1 >= this.stops.length) return this.finish(this.lines.bye); this.i++; this.told = false; this.say_ = []; return this.go(); } if (this.state === 'tell') return this.skip(); if (this.state === 'paused') { this.speak(this.lines.on); this.go(); } }
  skip() { this.told = true; this.say_ = []; this.next(); }
  end() { if (this.on) this.finish(this.lines.end); }
  finish(line) { this.does.loose(); this.state = 'back'; this.speak(line); this.does.home(); this.told = false; this.off = false; }
  // the player took a step, or touched the picture: they are let go at once
  took() { if (this.state === 'lead') this.pause(); else if (this.state === 'tell' && !this.off) { this.off = true; this.does.loose(); } }
  pause() { this.does.loose(); this.state = 'paused'; this.off = false; this.idle = this.away = 0; this.speak(this.told ? this.lines.stay : this.lines.wait); }
  // near: metres from her to the player; here: on foot in the hall; she, they: have arrived; held: a list is open, a talk goes on, the game rests
  step(dt, { near, here, she, they, held }) {
    if (this.on && !here) { if (this.state !== 'paused') { this.does.loose(); this.state = 'paused'; this.say_ = []; this.idle = 0; } } else if (held) return;
    if (this.say_.length && (this.t -= dt) <= 0) { this.say_.shift(); this.page(); }
    if (this.state === 'lead' && she && they && near < 5 && !this.say_.length) { this.state = 'tell'; this.does.turn(this.i); this.speak(this.stops[this.i].say, REST); return; }
    if (this.state === 'tell') { if (near > 7) { this.told = !this.say_.length; return this.pause(); } if (!this.say_.length) { this.told = true; if (this.off) this.pause(); else this.next(); } return; }
    if (this.state === 'paused') { this.idle += dt; this.away = !here || near > FAR ? this.away + dt : 0; if (this.away > GONE || this.idle > IDLE) { this.state = 'back'; if (here && near < 12) this.speak(this.lines.left); this.does.home(); } return; }
    if (this.state === 'back' && she) { this.state = 'home'; this.i = 0; this.told = false; }
  }
}
