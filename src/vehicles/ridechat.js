// What people say while they ride along with you: about the driving, what you pass, and to each other. Mostly they just look out of the window.
import { nick } from '../people/nick.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SAY = {
  off: ['Okay, let’s go!', 'Seat belt’s on. Go go go.', 'Can I pick the music?', 'Nice, I didn’t feel like walking anyway.', 'Mirrors? Good. Let’s go.'],
  fast: ['Uh, there are students on this campus!', 'Whoa, slow down a little?', 'Campus police is right over there, you know.', 'I would like to arrive alive, please.'],
  brake: ['Whoa! Easy on the brakes.', 'My coffee! Okay, I don’t have any. But still.', 'Good thing I had my seat belt on.'],
  hit: ['Hey! Watch out!', 'Um. Was that a curb?', 'That’s going to leave a mark.', 'Who gave you a license?'],
  stop: ['Why is it always red when I’m in the car?', 'So... are we there yet?', 'We could have walked by now.', 'No rush. I like sitting here.'],
  self: ['It’s driving itself. I still can’t get used to that.', 'So you just sit there now?', 'Is it weird that I trust the car more than you?'],
  here: ['And we’re here!', 'That’s us. Nice parking.', 'Here already? That was quick.'],
  out: ['Thanks for the ride!', 'That was nice. Thanks!', 'Smooth. Mostly.', 'Thanks! I owe you one.'],
  idle: ['Nice day for a drive.', 'I should be at my desk right now.', 'I never see this side of campus.', 'Did you see that squirrel?', 'We should do this more often.', 'This beats the walk from the parking lot.'],
};
const ABOUT = { 'Technology Hall front entrance': ['There’s OKT.', 'I had a class in OKT once. Never found the room.'], 'NSSTC front entrance': ['Home sweet NSSTC.', 'Back to work already?'], SWIRLL: ['That’s SWIRLL. They chase storms from there.', 'The trucks with the radars live there.'], 'UAH main entrance': ['There’s the big UAH sign.'], 'Jones Engineering Building': ['That one looks like it’s about to tip over.', 'I like how that building leans.'], 'Duck Pond': ['Look, the ducks are out.', 'I could sit by that pond all day.', 'One of those turtles stared at me once.'] };
const BOTH = [['So how’s your project going?', 'Don’t ask. Ask me next week.'], ['Did you have lunch yet?', 'Two coffees. Does that count?'], ['You got the good seat.', 'You have to be faster.'], ['Have you been to the pond lately?', 'A goose chased me. I’m taking a break.'], ['Is your code running yet?', 'It runs. It’s just wrong.'], ['Do you know where we’re going?', 'No. I thought you did.'], ['Is it always this quiet in here?', 'It was, until you asked.'], ['Do you trust the driver?', 'I’m in the car, aren’t I?'], ['What are you doing this weekend?', 'Sleeping. Maybe laundry, if it gets wild.'], ['Did you see my message?', 'I saw it. I’m still thinking of a good answer.'], ['Is it me or is it warm in here?', 'It’s you. You wore a jacket.'], ['Are you ready for your presentation?', 'I have a title slide. It’s a start.'], ['Coffee after this?', 'Always. You’re buying.'], ['How long have you been here now?', 'Long enough to know where the free food is.']];
// These also fit while the car just stands there.
const PARKED = [['Are we waiting for somebody?', 'I think this is the plan. Sitting here.'], ['Should we say something?', 'No, no. It’s nice in here.'], ['Nice parking spot.', 'Best view of a parking lot so far.'], ['Do you think we get out here?', 'Nobody told me anything.']];
export class RideChat {
  constructor(o) { Object.assign(this, o); o.rides.chatter = this; this.gap = 0; this.last = new Map(); this.said = new Map(); this.next = rnd(14, 26); this.el = document.createElement('div'); this.el.id = 'ridesay'; this.el.hidden = true; document.body.append(this.el); this.left = 0; this.u = 0; this.queue = []; this.had = []; }
  // All that was said on this ride, for the panel of listen.js.
  get ride() { return this.drive.on && this.drive.car && this.rides.along.length ? this.trip ||= { who: [], lines: [], n: 0, live: true, at: performance.now(), ride: true } : null; }
  // Two of them talk to each other; something they have not said for the longest time.
  both(L = BOTH) { const f = L.filter(t => (this.last.get(t[0]) ?? -1e9) < this.now - 600); if (!f.length) return false; const t = pick(f), [a, b] = [...this.who].sort(() => Math.random() - .5); this.last.set(t[0], this.now); this.say(a, t[0]); this.queue = [[b, t[1]]]; return true; }
  // Parked, or not off yet: only those who have company talk.
  wait(dt) { if ((this.next -= dt) > 0) return; this.next = rnd(22, 45); if (this.who.length > 1 && !(Math.random() < .4 && this.both(PARKED))) this.both(); }
  // One line; the caption is there because you cannot see who sits behind you.
  say(p, text) { (this.heard ||= []).push({ who: p, text, t: this.now }); if (this.heard.length > 12) this.heard.shift(); const T = this.ride; if (T) { T.lines.push([nick(p), text]); T.n++; T.at = performance.now(); if (T.lines.length > 80) T.lines.shift(); } const t = 2 + text.length * .055; p.say(text, t); this.el.replaceChildren(Object.assign(document.createElement('b'), { textContent: nick(p) + ' ' }), text); this.el.hidden = false; this.left = t; this.gap = t + 1.2; }
  // Not the same remark again for a while, and nothing over somebody else.
  on(k, every, L = SAY[k]) { if (this.gap > 0 || this.queue.length || (this.last.get(k) ?? -1e9) > this.now - every || !this.who.length || !L.length) return false; this.last.set(k, this.now); const fresh = L.filter(s => (this.said.get(s) ?? -1e9) < this.now - 400), s = pick(fresh.length ? fresh : L); this.said.set(s, this.now); this.say(pick(this.who), s); this.next = rnd(22, 50); return true; }
  update(dt) {
    const D = this.drive, on = D.on && D.car && !D.fading; this.now = (this.now || 0) + dt; this.gap -= dt; if (this.left > 0 && (this.left -= dt) <= 0) this.el.hidden = true; const all = this.rides.along; this.who = all.filter(p => !p.talking && !p.calling && !p.thinks);
    if (this.trip) this.trip.who = all; if (!on) { this.queue = []; if (!D.on) this.trip = null; this.moved = false; this.u = 0; for (const p of this.had) if (!p.aboard && this.far > 60) setTimeout(() => { if (!p.talking && !p.aboard) p.say(pick(SAY.out), 3); }, 300 + Math.random() * 900); this.had = []; this.far = 0; return; }
    this.had = all; if (this.people.talk || !this.who.length) { this.queue = []; return; } const v = Math.abs(D.u), was = this.u; this.u = v; this.far = (this.far || 0) + v * dt; this.dv = Math.max(0, (this.dv || 0) * Math.exp(-dt * 1.2) + Math.max(0, was - v)); this.still = v < .3 ? (this.still || 0) + dt : 0; const fsd = D.fsd?.on;
    if (this.queue.length) { if (this.gap <= 0) { const [p, s] = this.queue.shift(); if (p.aboard) this.say(p, s); } return; }
    const f = (D.crash || 0) > 2.5 ? 'hit' : this.dv > 5 && !fsd ? 'brake' : v > 17 && !fsd ? 'fast' : ''; if (f) this.felt = { k: f, t: this.now };
    if ((D.crash || 0) > 2.5 && this.on('hit', 9)) return; if (this.dv > 5 && !fsd && this.on('brake', 25)) { this.dv = 0; return; } if (v > 17 && !fsd && this.on('fast', 35)) return;
    if (!this.moved && v > 3) { this.moved = true; this.began = this.now; this.on('off', 60); return; } if (!this.moved) return this.wait(dt); if (fsd && !this.robot) { this.robot = true; if (this.on('self', 200)) return; } if (!fsd && this.robot) { this.robot = false; if (v < .5) { this.parked = true; if (this.on('here', 20)) return; } } if (v > 3) this.parked = false; if (this.parked) return this.wait(dt); if (this.still > 14 && this.on('stop', 60)) return;
    if ((this.look = (this.look || 0) - dt) < 0) { this.look = .5; for (const t of this.places()) if (ABOUT[t.name]) { const near = flat(t, D) < 48; if (near && v > 2 && !this.by?.has(t.name)) { (this.by ||= new Set()).add(t.name); if (this.now - this.began > 12 && Math.random() < .55 && this.on(t.name, 240, ABOUT[t.name])) return; } else if (!near) this.by?.delete(t.name); } }
    if (this.still > 25) return this.wait(dt);
    if ((this.next -= dt) > 0) return; this.next = rnd(22, 50); if (!(this.who.length > 1 && Math.random() < .7 && this.both())) this.on('idle', 20);
  }
}
